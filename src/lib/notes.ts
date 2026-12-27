import fs from "node:fs"
import path from "node:path"
import * as XLSX from "xlsx"
import { formatTime } from "./format"
import { entryKindSchema, noteRowSchema, type NoteRow } from "./schemas"

const DATA_SHEET = "السطور"
const EPISODE_FILE = /^e(\d{3})\.xlsx$/i
const EXPECTED_COLUMNS = ["at", "kind", "text"] as const
const AT_PATTERN = /^(\d{1,3}):([0-5]\d)$/

type ParsedTime = {
  minute: number
  second: number
  totalSeconds: number
}

/**
 * Accepts a timestamp either as text ("04:01" / "16:08") or as an Excel time
 * value (fraction of a day) in case a spreadsheet app converted the cell.
 */
function parseAtValue(value: unknown): ParsedTime | null {
  if (typeof value === "string") {
    const match = value.trim().match(AT_PATTERN)
    if (!match) return null

    const minute = Number(match[1])
    const second = Number(match[2])
    return { minute, second, totalSeconds: minute * 60 + second }
  }

  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    const totalSeconds = Math.round(value * 86400)
    const minute = Math.floor(totalSeconds / 60)
    const second = totalSeconds % 60
    if (minute > 999) return null
    return { minute, second, totalSeconds }
  }

  return null
}

function cellText(value: unknown): string {
  return value == null ? "" : String(value).trim()
}

/**
 * Parses and validates one lesson workbook. The «السطور» sheet must start
 * with the header row at,kind,text. Rows below it are validated with Zod;
 * an empty sheet body is valid for an episode still waiting to be indexed.
 */
export function parseNoteWorkbook(
  filePath: string,
  source: string,
  episode: number
): NoteRow[] {
  let workbook: XLSX.WorkBook

  try {
    workbook = XLSX.read(fs.readFileSync(filePath), { type: "buffer" })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`Could not read workbook ${source}: ${message}`)
  }

  const sheetName = workbook.Sheets[DATA_SHEET]
    ? DATA_SHEET
    : workbook.SheetNames[0]
  const sheet = sheetName ? workbook.Sheets[sheetName] : undefined
  if (!sheet) {
    throw new Error(`No worksheet found in ${source}`)
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: true,
    defval: null,
    blankrows: true,
  })

  const headerCells = ((rows[0] ?? []) as unknown[]).map((cell) =>
    cellText(cell).toLowerCase()
  )
  while (headerCells.length > 0 && headerCells[headerCells.length - 1] === "") {
    headerCells.pop()
  }

  if (headerCells.join(",") !== EXPECTED_COLUMNS.join(",")) {
    throw new Error(
      `Expected header "${EXPECTED_COLUMNS.join(",")}" in sheet «${sheetName}» of ${source}, found "${headerCells.join(",")}"`
    )
  }

  const result: NoteRow[] = []

  for (let index = 1; index < rows.length; index++) {
    const row = (rows[index] ?? []) as unknown[]
    const atRaw = row[0]
    const kindStr = cellText(row[1])
    const textStr = cellText(row[2])

    const atEmpty =
      atRaw == null || (typeof atRaw === "string" && atRaw.trim() === "")

    // Pre-formatted empty template rows are ignored.
    if (atEmpty && kindStr === "" && textStr === "") continue

    const rowNumber = index + 1

    if (!textStr) {
      throw new Error(`Row ${rowNumber} in ${source}: text is required`)
    }

    const parsedTime = parseAtValue(atRaw)
    if (!parsedTime) {
      throw new Error(
        `Row ${rowNumber} in ${source}: invalid timestamp ${JSON.stringify(atRaw)} (expected MM:SS text such as 04:01)`
      )
    }

    const kindResult = entryKindSchema.safeParse(
      (kindStr || "topic").toLowerCase()
    )
    if (!kindResult.success) {
      throw new Error(
        `Row ${rowNumber} in ${source}: invalid kind "${kindStr}" (expected book, chapter, hadith or topic)`
      )
    }

    const parsedRow = noteRowSchema.safeParse({
      minute: parsedTime.minute,
      second: parsedTime.second,
      totalSeconds: parsedTime.totalSeconds,
      time: formatTime(parsedTime.totalSeconds),
      detail: textStr,
      episode,
      kind: kindResult.data,
    })

    if (!parsedRow.success) {
      throw new Error(
        `Row ${rowNumber} in ${source}: ${parsedRow.error.message}`
      )
    }

    result.push(parsedRow.data)
  }

  return result
}

function listWorkbooks(directory: string): string[] {
  if (!fs.existsSync(directory)) return []

  return fs
    .readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      if (entry.name.startsWith("~$")) return [] // Excel lock file
      const fullPath = path.join(directory, entry.name)
      if (entry.isDirectory()) return listWorkbooks(fullPath)
      return entry.isFile() && entry.name.toLowerCase().endsWith(".xlsx")
        ? [fullPath]
        : []
    })
    .sort((a, b) => a.localeCompare(b))
}

/** Loads all lesson workbooks, validates them, and orders rows by lesson. */
export function getNoteRows(): NoteRow[] {
  const notesRoot = path.resolve(process.cwd(), "src/data/lecture-notes")

  if (!fs.existsSync(notesRoot)) {
    throw new Error(
      `Lecture notes directory not found at ${notesRoot}. Run commands from the project root.`
    )
  }

  return listWorkbooks(notesRoot)
    .flatMap((filePath) => {
      const source = path.relative(notesRoot, filePath)
      const fileName = path.basename(filePath)
      const match = fileName.match(EPISODE_FILE)
      const episode = match ? Number(match[1]) : 0

      if (!match || episode < 1) {
        throw new Error(
          `Lecture note files must be named like e026.xlsx — got ${source}`
        )
      }

      return parseNoteWorkbook(filePath, source, episode)
    })
    .toSorted((a, b) => a.episode - b.episode)
}
