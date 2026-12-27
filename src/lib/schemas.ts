import { z } from "astro/zod"

/* ------------------------------------------------------------------ */
/* Raw inputs                                                          */
/* ------------------------------------------------------------------ */

export const episodeSchema = z.object({
  id: z.string().min(1),
  episode_number: z.number().int().positive(),
  url: z.url(),
  thumbnail: z.url(),
  duration: z.number().nullable().optional(),
})

export type PlaylistEpisode = z.infer<typeof episodeSchema>

export const entryKindSchema = z.enum(["book", "chapter", "hadith", "topic"])
export type EntryKind = z.infer<typeof entryKindSchema>

/** One data row of a lesson XLSX sheet (columns: at, kind, text). */
export const noteCsvRowSchema = z.object({
  /** Timestamp written as M:SS or MM:SS (minutes up to 999). */
  at: z
    .string()
    .trim()
    .regex(/^\d{1,3}:[0-5]\d$/, "use M:SS or MM:SS"),
  /** Blank for regular commentary; book/chapter/hadith rows declare their kind. */
  kind: z.string().trim().optional().default(""),
  text: z.string().trim().min(1),
})

export type NoteCsvRow = z.infer<typeof noteCsvRowSchema>

export const noteRowSchema = z.object({
  minute: z.number().int().nonnegative(),
  second: z.number().int().min(0).max(59),
  totalSeconds: z.number().int().nonnegative(),
  time: z.string(),
  detail: z.string().min(1),
  episode: z.number().int().positive(),
  kind: entryKindSchema,
})

export type NoteRow = z.infer<typeof noteRowSchema>

/* ------------------------------------------------------------------ */
/* Domain                                                              */
/* ------------------------------------------------------------------ */

export const timelineEntrySchema = z.object({
  id: z.string(),
  detail: z.string(),
  episode: z.number().int().positive(),
  minute: z.number().int().nonnegative(),
  second: z.number().int().min(0).max(59),
  totalSeconds: z.number().int().nonnegative(),
  time: z.string(),
  kind: entryKindSchema,
  book: z.string(),
  chapter: z.string(),
  /** Direct YouTube link at the exact second (empty when the episode is missing from the playlist). */
  url: z.url().or(z.literal("")),
})

export type TimelineEntry = z.infer<typeof timelineEntrySchema>

export const chapterSchema = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  startEpisode: z.number().int().positive(),
  startSecond: z.number().int().nonnegative(),
  endEpisode: z.number().int().positive(),
  hadithCount: z.number().int().nonnegative(),
  url: z.url().or(z.literal("")),
})

export type Chapter = z.infer<typeof chapterSchema>

export const bookSchema = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  startEpisode: z.number().int().positive(),
  startSecond: z.number().int().nonnegative(),
  endEpisode: z.number().int().positive(),
  hadithCount: z.number().int().nonnegative(),
  url: z.url().or(z.literal("")),
  chapters: z.array(chapterSchema),
})

export type Book = z.infer<typeof bookSchema>

export const siteEpisodeSchema = z.object({
  number: z.number().int().positive(),
  /** Lesson title derived from the books it covers. */
  title: z.string(),
  books: z.array(z.string()),
  url: z.url().or(z.literal("")),
  thumbnail: z.url().or(z.literal("")),
  duration: z.number().int().positive().nullable(),
  entryCount: z.number().int().nonnegative(),
  hadithCount: z.number().int().nonnegative(),
  entries: z.array(timelineEntrySchema),
})

export type SiteEpisode = z.infer<typeof siteEpisodeSchema>

export const siteStatsSchema = z.object({
  books: z.number().int().nonnegative(),
  chapters: z.number().int().nonnegative(),
  hadiths: z.number().int().nonnegative(),
  topics: z.number().int().nonnegative(),
  entries: z.number().int().nonnegative(),
  indexedEpisodes: z.number().int().nonnegative(),
  playlistEpisodes: z.number().int().nonnegative(),
})

export type SiteStats = z.infer<typeof siteStatsSchema>

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

export const searchItemTypeSchema = z.enum([
  "book",
  "chapter",
  "hadith",
  "topic",
  "episode",
])
export type SearchItemType = z.infer<typeof searchItemTypeSchema>

export const searchItemSchema = z.object({
  id: z.string(),
  type: searchItemTypeSchema,
  title: z.string(),
  /** Secondary line: parent book, lesson number, counts... */
  context: z.string(),
  /** Pre-normalised text used for matching on the client. */
  haystack: z.string(),
  href: z.string(),
  external: z.boolean(),
  time: z.string().optional(),
  episode: z.number().int().positive().optional(),
})

export type SearchItem = z.infer<typeof searchItemSchema>
