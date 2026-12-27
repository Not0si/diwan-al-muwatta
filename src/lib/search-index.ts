import { z } from "astro/zod"
import {
  countChapters,
  countEntries,
  countHadiths,
  formatRange,
} from "./format"
import { routes } from "./routes"
import {
  searchItemSchema,
  type Book,
  type SearchItem,
  type SiteEpisode,
  type TimelineEntry,
} from "./schemas"
import { normalizeArabic } from "./text"

type SearchIndexInput = {
  books: Book[]
  episodes: SiteEpisode[]
  timeline: TimelineEntry[]
}

/**
 * Builds the searchable catalogue embedded in /search-index.json.
 * Timeline "كتاب" and "باب" lines are represented by the richer book and
 * chapter entries, so only hadith and topic lines are indexed from the timeline.
 */
export function buildSearchIndex({
  books,
  episodes,
  timeline,
}: SearchIndexInput): SearchItem[] {
  const items: SearchItem[] = []

  for (const book of books) {
    const context = `${countChapters(book.chapters.length)} · ${countHadiths(book.hadithCount)}`
    items.push({
      id: `book-${book.number}`,
      type: "book",
      title: book.title,
      context: `الكتاب ${book.number} · ${context}`,
      haystack: normalizeArabic(
        `كتاب ${book.title} ${context} الدرس ${formatRange(book.startEpisode, book.endEpisode)}`
      ),
      href: routes.bookAnchor(book.number),
      external: false,
      episode: book.startEpisode,
    })

    for (const chapter of book.chapters) {
      const chapterContext = `${book.title} · ${countHadiths(chapter.hadithCount)}`
      items.push({
        id: `chapter-${book.number}-${chapter.number}`,
        type: "chapter",
        title: chapter.title,
        context: chapterContext,
        haystack: normalizeArabic(
          `باب ${chapter.title} ${book.title} ${countHadiths(chapter.hadithCount)} الدرس ${formatRange(chapter.startEpisode, chapter.endEpisode)}`
        ),
        href: routes.chapterAnchor(book.number, chapter.number),
        external: false,
        episode: chapter.startEpisode,
      })
    }
  }

  for (const episode of episodes) {
    items.push({
      id: `episode-${episode.number}`,
      type: "episode",
      title: `الدرس ${episode.number}`,
      context: `${episode.title} · ${countEntries(episode.entryCount)}`,
      haystack: normalizeArabic(
        `الدرس ${episode.number} الحلقة ${episode.number} ${episode.title} ${episode.books.join(" ")}`
      ),
      href: routes.episode(episode.number),
      external: false,
      episode: episode.number,
    })
  }

  for (const entry of timeline) {
    if (entry.kind !== "hadith" && entry.kind !== "topic") continue

    const context = entry.book
      ? `الدرس ${entry.episode} · ${entry.book}`
      : `الدرس ${entry.episode} · المدخل`

    const destination = entry.url
      ? entry.url
      : `${routes.episode(entry.episode)}#${entry.id}`

    items.push({
      id: entry.id,
      type: entry.kind,
      title: entry.detail,
      context,
      haystack: normalizeArabic(
        [
          entry.kind === "hadith" ? "حديث" : "مسألة",
          entry.detail,
          entry.book,
          entry.chapter,
          `الدرس ${entry.episode}`,
          `الحلقة ${entry.episode}`,
          entry.time,
        ].join(" ")
      ),
      href: destination,
      external: Boolean(entry.url),
      time: entry.time,
      episode: entry.episode,
    })
  }

  return z.array(searchItemSchema).parse(items)
}
