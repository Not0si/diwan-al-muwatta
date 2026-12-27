import { z } from "astro/zod"
import {
  bookSchema,
  type Book,
  type Chapter,
  type PlaylistEpisode,
  type TimelineEntry,
} from "./schemas"
import { buildTimestampUrl } from "./youtube"

type ChapterAcc = {
  number: number
  title: string
  startEpisode: number
  startSecond: number
  endEpisode: number
  hadithCount: number
  order: number
}

type BookAcc = {
  number: number
  title: string
  startEpisode: number
  startSecond: number
  endEpisode: number
  hadithCount: number
  chapters: Map<string, ChapterAcc>
  chapterOrder: string[]
}

/**
 * Derives the book → chapter tree from the flat timeline.
 * A book starts at a "كتاب …" line and a chapter at a "باب …" line.
 */
export function buildBooks(
  timeline: TimelineEntry[],
  playlistByEpisode: Map<number, PlaylistEpisode>
): Book[] {
  const books = new Map<string, BookAcc>()
  const bookOrder: string[] = []
  let bookCounter = 0
  let chapterCounter = 0

  for (const entry of timeline) {
    // Intro rows before the first book are not part of the index tree.
    if (!entry.book) continue

    let book = books.get(entry.book)
    if (!book) {
      bookCounter++
      chapterCounter = 0

      book = {
        number: bookCounter,
        title: entry.book,
        startEpisode: entry.episode,
        startSecond: entry.totalSeconds,
        endEpisode: entry.episode,
        hadithCount: 0,
        chapters: new Map(),
        chapterOrder: [],
      }

      books.set(entry.book, book)
      bookOrder.push(entry.book)
    }

    book.endEpisode = entry.episode
    if (entry.kind === "hadith") book.hadithCount++

    if (!entry.chapter) continue

    let chapter = book.chapters.get(entry.chapter)
    if (!chapter) {
      chapterCounter++
      chapter = {
        number: chapterCounter,
        title: entry.chapter,
        startEpisode: entry.episode,
        startSecond: entry.totalSeconds,
        endEpisode: entry.episode,
        hadithCount: 0,
        order: chapterCounter,
      }

      book.chapters.set(entry.chapter, chapter)
      book.chapterOrder.push(entry.chapter)
    }

    chapter.endEpisode = entry.episode
    if (entry.kind === "hadith") chapter.hadithCount++
  }

  const result: Book[] = bookOrder.map((title) => {
    const book = books.get(title)!

    const chapters: Chapter[] = book.chapterOrder.map((chapterTitle) => {
      const chapter = book.chapters.get(chapterTitle)!
      const episodeUrl = playlistByEpisode.get(chapter.startEpisode)?.url ?? ""

      return {
        number: chapter.number,
        title: chapter.title,
        startEpisode: chapter.startEpisode,
        startSecond: chapter.startSecond,
        endEpisode: chapter.endEpisode,
        hadithCount: chapter.hadithCount,
        url: buildTimestampUrl(episodeUrl, chapter.startSecond),
      }
    })

    const bookEpisodeUrl = playlistByEpisode.get(book.startEpisode)?.url ?? ""

    return {
      number: book.number,
      title: book.title,
      startEpisode: book.startEpisode,
      startSecond: book.startSecond,
      endEpisode: book.endEpisode,
      hadithCount: book.hadithCount,
      url: buildTimestampUrl(bookEpisodeUrl, book.startSecond),
      chapters,
    }
  })

  return z.array(bookSchema).parse(result)
}
