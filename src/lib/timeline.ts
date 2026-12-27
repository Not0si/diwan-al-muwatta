import type { NoteRow, PlaylistEpisode, TimelineEntry } from "./schemas"
import { buildTimestampUrl } from "./youtube"

type ProcessedEntry = Omit<TimelineEntry, "url">

/**
 * Walks rows in order and attaches the current book / chapter context.
 * Rows before the first "كتاب" row stay without a book (they are an intro).
 * The kind is explicit in the XLSX data, not inferred from the text.
 */
export function processTimeline(rows: NoteRow[]): ProcessedEntry[] {
  let currentBook = ""
  let currentChapter = ""

  return rows.map((row, index) => {
    if (row.kind === "book") {
      currentBook = row.detail
      currentChapter = ""
    } else if (row.kind === "chapter") {
      currentChapter = row.detail
    }

    return {
      id: `entry-${index}`,
      detail: row.detail,
      episode: row.episode,
      minute: row.minute,
      second: row.second,
      totalSeconds: row.totalSeconds,
      time: row.time,
      kind: row.kind,
      book: currentBook,
      chapter: currentChapter,
    }
  })
}

export function attachEntryUrls(
  entries: ProcessedEntry[],
  playlistByEpisode: Map<number, PlaylistEpisode>
): TimelineEntry[] {
  return entries.map((entry) => {
    const episodeUrl = playlistByEpisode.get(entry.episode)?.url ?? ""
    return {
      ...entry,
      url: buildTimestampUrl(episodeUrl, entry.totalSeconds),
    }
  })
}
