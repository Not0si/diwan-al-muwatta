import ExcelJS from "exceljs"

export const DATA_SHEET = "السطور"
export const INSTRUCTIONS_SHEET = "تعليمات"

const COLORS = {
  indigo: "FF172B52",
  deep: "FF0E1A33",
  saffron: "FFE3A544",
  paper: "FFFCFBF7",
  soft: "FFF1EEE7",
  ink: "FF141A24",
  line: "FFD8D3C8",
  muted: "FF5C6776",
}

const INSTRUCTIONS = [
  "1) افتح ورقة «السطور» واكتب سطور الدرس بدءًا من الصف الثاني (تحت صف العناوين).",
  "2) عمود at: الطابع الزمني داخل الفيديو بصيغة MM:SS، مثل 04:01 أو 16:08. اترك الخلية نصًّا.",
  "3) عمود kind: اتركه فارغًا للمسألة أو الشرح العادي، أو اختر: book (بداية كتاب)، chapter (بداية باب)، hadith (حديث).",
  "4) عمود text: نص السطر كما تريد ظهوره في الجدول الزمني والبحث.",
  "5) حافظ على ترتيب السطور كما وردت في الدرس؛ الترتيب هو ما يحدد علاقة كل سطر بالكتاب والباب.",
  "6) لا تغيّر أسماء الأعمدة (at, kind, text) ولا اسم ورقة «السطور».",
  "7) أمثلة:  at=04:01 / kind=(فارغ) / text=معاملة السائلين — at=16:08 / kind=hadith / text=الحديث 17",
  "8) ملف فيه صف العنوان فقط صالح للدروس التي لم تُفهرس بعد؛ سيظهر الدرس تلقائيًا بعد إضافة أول سطر.",
  "9) احفظ الملف بصيغة xlsx ثم شغّل المشروع (npm run dev) لمعاينة النتيجة.",
]

function styleHeader(sheet) {
  const header = sheet.getRow(1)
  header.height = 26
  for (let col = 1; col <= 3; col++) {
    const cell = header.getCell(col)
    cell.font = {
      name: "Arial",
      bold: true,
      size: 11,
      color: { argb: "FFF7F2E7" },
    }
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: COLORS.indigo },
    }
    cell.alignment = { vertical: "middle", horizontal: "center" }
    cell.border = {
      bottom: { style: "medium", color: { argb: COLORS.saffron } },
    }
  }

  sheet.getCell("A1").note =
    "الطابع الزمني داخل الفيديو بصيغة MM:SS، مثل 04:01 أو 16:08."
  sheet.getCell("B1").note =
    "فارغ = مسألة/شرح عادي. القيم: book / chapter / hadith (أو topic)."
  sheet.getCell("C1").note = "نص السطر كما يظهر في الجدول الزمني والبحث."
}

function addInstructionsSheet(workbook, episode) {
  const info = workbook.addWorksheet(INSTRUCTIONS_SHEET, {
    views: [{ rightToLeft: true, showGridLines: false }],
  })
  info.getColumn(1).width = 105

  const title = info.getRow(1)
  title.height = 32
  const titleCell = title.getCell(1)
  titleCell.value = `ديوان الموطأ — طريقة تعبئة ملف الدرس ${episode}`
  titleCell.font = {
    name: "Arial",
    bold: true,
    size: 14,
    color: { argb: "FFF7F2E7" },
  }
  titleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: COLORS.deep },
  }
  titleCell.alignment = { vertical: "middle", horizontal: "right" }
  info.mergeCells("A1:B1")
  info.getColumn(2).width = 4

  INSTRUCTIONS.forEach((text, index) => {
    const row = info.addRow([text])
    row.height = text.length > 95 ? 34 : 24
    const cell = row.getCell(1)
    cell.font = {
      name: "Arial",
      size: 11,
      color: { argb: index % 2 === 0 ? COLORS.ink : COLORS.muted },
    }
    cell.alignment = { vertical: "middle", horizontal: "right", wrapText: true }
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: index % 2 === 0 ? COLORS.paper : COLORS.soft },
    }
  })
}

/**
 * Builds a styled lesson workbook with one data sheet («السطور») and one
 * instructions sheet («تعليمات»). `entries` is optional; an empty array
 * produces the standard blank template for an unindexed episode.
 */
export async function writeLessonWorkbook(filePath, episode, entries = []) {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = "ديوان الموطأ"
  workbook.lastModifiedBy = "ديوان الموطأ"
  workbook.title = `الدرس ${episode} — ديوان الموطأ`
  workbook.subject = "فهرس سطور الدرس"
  workbook.created = new Date()
  workbook.modified = new Date()

  const sheet = workbook.addWorksheet(DATA_SHEET, {
    views: [
      {
        rightToLeft: true,
        state: "frozen",
        ySplit: 1,
        activeCell: "A2",
        showGridLines: true,
      },
    ],
    properties: { defaultRowHeight: 21 },
  })

  sheet.columns = [
    { header: "at", key: "at", width: 13 },
    { header: "kind", key: "kind", width: 16 },
    { header: "text", key: "text", width: 80 },
  ]
  styleHeader(sheet)

  // Pre-format a generous editable area so Excel keeps timestamps as text
  // and wraps long commentary lines. Existing lesson rows are filled below.
  const editableRows = Math.max(200, entries.length + 1)

  for (let row = 2; row <= editableRows; row++) {
    const atCell = sheet.getCell(row, 1)
    atCell.numFmt = "@"
    atCell.alignment = { vertical: "top", horizontal: "center" }

    const kindCell = sheet.getCell(row, 2)
    kindCell.alignment = { vertical: "top", horizontal: "center" }

    const textCell = sheet.getCell(row, 3)
    textCell.numFmt = "@"
    textCell.alignment = {
      vertical: "top",
      horizontal: "right",
      wrapText: true,
    }
  }

  entries.forEach((entry, index) => {
    const row = sheet.getRow(index + 2)
    row.getCell(1).value = entry.at
    row.getCell(2).value =
      entry.kind && entry.kind !== "topic" ? entry.kind : null
    row.getCell(3).value = entry.text

    const kindCell = row.getCell(2)
    kindCell.font = {
      name: "Arial",
      size: 11,
      bold: entry.kind === "book" || entry.kind === "chapter",
      color: {
        argb:
          entry.kind === "hadith"
            ? "FF9D2C46"
            : entry.kind === "book"
              ? "FF172B52"
              : COLORS.ink,
      },
    }
    const atCell = row.getCell(1)
    atCell.font = { name: "Arial", size: 11, color: { argb: COLORS.muted } }
  })

  const validationEnd = Math.max(500, entries.length + 1)
  sheet.dataValidations.add(`B2:B${validationEnd}`, {
    type: "list",
    allowBlank: true,
    formulae: ['"book,chapter,hadith,topic"'],
    showErrorMessage: true,
    errorStyle: "stop",
    errorTitle: "نوع غير معروف",
    error:
      "اختر book أو chapter أو hadith أو topic، أو اترك الخلية فارغة للمسألة العادية.",
    showInputMessage: true,
    promptTitle: "نوع السطر",
    prompt: "فارغ = مسألة عادية · book / chapter / hadith",
  })

  sheet.autoFilter = { from: "A1", to: "C1" }

  addInstructionsSheet(workbook, episode)

  await workbook.xlsx.writeFile(filePath)
}
