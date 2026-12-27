import { getCollection } from "astro:content"
import { z } from "astro/zod"
import { buildBooks } from "./books"
import { buildEpisodes } from "./episodes"
import { getNoteRows } from "./notes"
import {
  episodeSchema,
  timelineEntrySchema,
  type Book,
  type PlaylistEpisode,
  type SiteEpisode,
  type SiteStats,
  type TimelineEntry,
} from "./schemas"
import { attachEntryUrls, processTimeline } from "./timeline"

export interface SiteData {
  playlist: PlaylistEpisode[]
  timeline: TimelineEntry[]
  books: Book[]
  episodes: SiteEpisode[]
  stats: SiteStats
}

let cached: Promise<SiteData> | null = null

async function loadSiteData(): Promise<SiteData> {
  const [playlistEntries, noteRows] = await Promise.all([
    getCollection("kursiPlaylist"),
    Promise.resolve(getNoteRows()),
  ])

  const playlist = z
    .array(episodeSchema)
    .parse(playlistEntries.map((entry) => entry.data))
    .toSorted((a, b) => a.episode_number - b.episode_number)

  const playlistByEpisode = new Map<number, PlaylistEpisode>(
    playlist.map((episode) => [episode.episode_number, episode])
  )

  const timeline = z
    .array(timelineEntrySchema)
    .parse(attachEntryUrls(processTimeline(noteRows), playlistByEpisode))

  const episodes = buildEpisodes(timeline, playlistByEpisode)
  const books = buildBooks(timeline, playlistByEpisode)

  const stats: SiteStats = {
    books: books.length,
    chapters: books.reduce((sum, book) => sum + book.chapters.length, 0),
    hadiths: timeline.filter((entry) => entry.kind === "hadith").length,
    topics: timeline.filter((entry) => entry.kind === "topic").length,
    entries: timeline.length,
    indexedEpisodes: episodes.length,
    playlistEpisodes: playlist.length,
  }

  return { playlist, timeline, books, episodes, stats }
}

/**
 * Single cached entry point for derived site data.
 * Astro reuses modules across pages during a build, so the Markdown notes are
 * parsed once instead of once per page.
 */
export function getSiteData(): Promise<SiteData> {
  cached ??= loadSiteData()
  return cached
}
