/** Western numerals without grouping, matching timestamps and hadith numbers. */
export function formatNumber(value: number | null | undefined): string {
  return value == null
    ? ""
    : value.toLocaleString("en-US", { useGrouping: false })
}

/** Formats a duration in seconds as M:SS (or H:MM:SS for long recordings). */
export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
  }

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

/** Two-digit index such as 01, 02 — purely visual ordering. */
export function pad2(value: number): string {
  return String(value).padStart(2, "0")
}

export interface PluralForms {
  one: string
  two: string
  few: string
  many: string
}

/**
 * Arabic counted noun agreement:
 * 1 -> "كتاب واحد", 2 -> "كتابان", 3–10 -> "3 كتب", 11+ -> "11 كتابًا".
 */
export function formatCount(count: number, forms: PluralForms): string {
  if (count === 1) return forms.one
  if (count === 2) return forms.two
  if (count >= 3 && count <= 10) return `${formatNumber(count)} ${forms.few}`
  return `${formatNumber(count)} ${forms.many}`
}

export const countForms = {
  book: { one: "كتاب واحد", two: "كتابان", few: "كتب", many: "كتابًا" },
  chapter: { one: "باب واحد", two: "بابان", few: "أبواب", many: "بابًا" },
  hadith: { one: "حديث واحد", two: "حديثان", few: "أحاديث", many: "حديثًا" },
  lesson: { one: "درس واحد", two: "درسان", few: "دروس", many: "درسًا" },
  entry: { one: "سطر واحد", two: "سطران", few: "أسطر", many: "سطرًا" },
  topic: { one: "مسألة واحدة", two: "مسألتان", few: "مسائل", many: "مسألة" },
} satisfies Record<string, PluralForms>

export const countBooks = (n: number) => formatCount(n, countForms.book)
export const countChapters = (n: number) => formatCount(n, countForms.chapter)
export const countHadiths = (n: number) => formatCount(n, countForms.hadith)
export const countLessons = (n: number) => formatCount(n, countForms.lesson)
export const countEntries = (n: number) => formatCount(n, countForms.entry)

/** Joins two numbers as an Arabic range: "1–8" (or a single number). */
export function formatRange(start: number, end: number): string {
  return start === end
    ? formatNumber(start)
    : `${formatNumber(start)}–${formatNumber(end)}`
}
