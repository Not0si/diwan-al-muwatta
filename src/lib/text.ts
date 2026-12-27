const DIACRITICS_OR_INVISIBLE =
  /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200E\u200F\u202A-\u202E\u2066-\u2069]/u

function normalizeChar(ch: string): string {
  if (ch >= "\u0660" && ch <= "\u0669") {
    return String(ch.charCodeAt(0) - 0x0660)
  }
  if (ch >= "\u06F0" && ch <= "\u06F9") {
    return String(ch.charCodeAt(0) - 0x06f0)
  }

  return ch
    .toLowerCase()
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
}

/**
 * Normalises Arabic text so a search for "الطهاره" finds "الطَّهَارَة"
 * and "احاديث" finds "الأحاديث". Shared by the build (search index)
 * and the browser (query + filters).
 */
export function normalizeArabic(input: string): string {
  return normalizeWithMap(input).text
}

/**
 * Normalises text while keeping a map from every normalised character back
 * to its index in the original string. Used to highlight matches without
 * losing the original diacritics or spelling.
 */
export function normalizeWithMap(input: string): {
  text: string
  map: number[]
} {
  let text = ""
  const map: number[] = []
  let pendingSpace = false

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]

    if (DIACRITICS_OR_INVISIBLE.test(ch)) continue

    if (/\s/.test(ch)) {
      pendingSpace = text.length > 0
      continue
    }

    if (pendingSpace) {
      text += " "
      map.push(i)
      pendingSpace = false
    }

    const normalized = normalizeChar(ch)
    for (let k = 0; k < normalized.length; k++) {
      text += normalized[k]
      map.push(i)
    }
  }

  return { text, map }
}
