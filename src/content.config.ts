import { defineCollection } from "astro:content"
import { file } from "astro/loaders"
import { episodeSchema } from "./lib/schemas"

/**
 * Playlist metadata fetched from YouTube (see scripts/fetch-playlist.sh).
 * Validated when the content layer loads so a broken fetch fails the build.
 */
const kursiPlaylist = defineCollection({
  loader: file("src/data/kursi_playlist/kursi_playlist.json"),
  schema: episodeSchema,
})

// Lecture notes live as XLSX workbooks under src/data/lecture-notes
// (one file per lesson) and are parsed and validated in src/lib/notes.ts.
export const collections = { kursiPlaylist }
