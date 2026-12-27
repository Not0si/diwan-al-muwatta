import { normalizeArabic, normalizeWithMap } from "./text"

export interface HighlightSegment {
  text: string
  highlight: boolean
}

const TRAILING_MARK = /[\u064B-\u065F\u0670]/

/**
 * Splits original text into plain/highlighted segments for the given query.
 * Matching happens on the normalised text so "الطهاره" highlights "الطَّهَارَة",
 * while segments keep the original spelling and diacritics.
 */
export function highlightSegments(
  original: string,
  rawQuery: string
): HighlightSegment[] {
  const tokens = normalizeArabic(rawQuery).split(" ").filter(Boolean)
  if (tokens.length === 0) return [{ text: original, highlight: false }]

  const { text: normalized, map } = normalizeWithMap(original)
  if (!normalized) return [{ text: original, highlight: false }]

  const ranges: [number, number][] = []

  for (const token of tokens) {
    let from = 0
    while (from <= normalized.length - token.length) {
      const index = normalized.indexOf(token, from)
      if (index === -1) break

      const startOriginal = map[index]
      let endOriginal = map[index + token.length - 1] + 1
      // Keep trailing vowel marks inside the highlighted span.
      while (
        endOriginal < original.length &&
        TRAILING_MARK.test(original[endOriginal])
      ) {
        endOriginal++
      }

      ranges.push([startOriginal, endOriginal])
      from = index + Math.max(1, token.length)
    }
  }

  if (ranges.length === 0) return [{ text: original, highlight: false }]

  ranges.sort((a, b) => a[0] - b[0])

  const merged: [number, number][] = []
  for (const range of ranges) {
    const last = merged[merged.length - 1]
    if (last && range[0] <= last[1]) {
      last[1] = Math.max(last[1], range[1])
    } else {
      merged.push([range[0], range[1]])
    }
  }

  const segments: HighlightSegment[] = []
  let cursor = 0

  for (const [start, end] of merged) {
    if (start > cursor) {
      segments.push({ text: original.slice(cursor, start), highlight: false })
    }
    segments.push({ text: original.slice(start, end), highlight: true })
    cursor = end
  }

  if (cursor < original.length) {
    segments.push({ text: original.slice(cursor), highlight: false })
  }

  return segments.filter((segment) => segment.text.length > 0)
}
