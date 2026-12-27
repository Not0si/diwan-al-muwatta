import type { EntryKind, SearchItemType } from "./schemas"

export const KIND_LABELS: Record<EntryKind, string> = {
  book: "كتاب",
  chapter: "باب",
  hadith: "حديث",
  topic: "مسألة",
}

export const SEARCH_TYPE_LABELS: Record<SearchItemType, string> = {
  book: "كتاب",
  chapter: "باب",
  hadith: "حديث",
  topic: "مسألة",
  episode: "درس",
}

export const SEARCH_FILTERS: {
  value: SearchItemType | "all"
  label: string
}[] = [
  { value: "all", label: "الكل" },
  { value: "book", label: "الكتب" },
  { value: "chapter", label: "الأبواب" },
  { value: "hadith", label: "الأحاديث" },
  { value: "topic", label: "المسائل" },
  { value: "episode", label: "الدروس" },
]
