#!/usr/bin/env node
/**
 * Creates a ready-to-edit XLSX note file for a lesson number.
 * Usage: npm run new-lesson -- 28   (or the VS Code task "Diwan: درس جديد")
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { writeLessonWorkbook } from "./lesson-workbook.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const notesRoot = path.join(root, "src/data/lecture-notes")

const raw = process.argv[2]
const episode = Number(raw)

if (!Number.isInteger(episode) || episode < 1) {
  console.error(
    "Usage: npm run new-lesson -- <lesson number>  (positive integer)"
  )
  process.exit(1)
}

const groupStart = Math.floor((episode - 1) / 20) * 20 + 1
const groupEnd = groupStart + 19
const folder = `${String(groupStart).padStart(3, "0")}-${String(groupEnd).padStart(3, "0")}`
const fileName = `e${String(episode).padStart(3, "0")}.xlsx`
const filePath = path.join(notesRoot, folder, fileName)
const relativePath = path.relative(root, filePath)

if (fs.existsSync(filePath)) {
  console.log(`already exists: ${relativePath}`)
  process.exit(0)
}

fs.mkdirSync(path.dirname(filePath), { recursive: true })
await writeLessonWorkbook(filePath, episode, [])

console.log(`created: ${relativePath}`)
