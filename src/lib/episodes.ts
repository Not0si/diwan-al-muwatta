import { z } from "astro/zod"
import {
  siteEpisodeSchema,
  type PlaylistEpisode,
  type SiteEpisode,
  type TimelineEntry,
} from "./schemas"

/** Groups timeline entries by lesson and joins playlist metadata. */
export function buildEpisodes(
  timeline: TimelineEntry[],
  playlistByEpisode: Map<number, PlaylistEpisode>
): SiteEpisode[] {
  const grouped = new Map<number, TimelineEntry[]>()

  for (const entry of timeline) {
    const bucket = grouped.get(entry.episode)
    if (bucket) bucket.push(entry)
    else grouped.set(entry.episode, [entry])
  }

  const episodes: SiteEpisode[] = [...grouped.entries()]
    .toSorted(([a], [b]) => a - b)
    .map(([number, entries]) => {
      const meta = playlistByEpisode.get(number)
      const books = [
        ...new Set(entries.map((entry) => entry.book).filter(Boolean)),
      ]

      return {
        number,
        title: books.length > 0 ? books.join(" · ") : "—",
        books,
        url: meta?.url ?? "",
        thumbnail: meta?.thumbnail ?? "",
        duration: meta?.duration ?? null,
        entryCount: entries.length,
        hadithCount: entries.filter((entry) => entry.kind === "hadith").length,
        entries,
      }
    })

  return z.array(siteEpisodeSchema).parse(episodes)
}
