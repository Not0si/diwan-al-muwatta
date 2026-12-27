/** Single source of truth for internal links. */
export const routes = {
  home: "/",
  diwan: "/diwan",
  timeline: "/timeline",
  disclaimer: "/disclaimer",
  episode: (episode: number) => `/episodes/${episode}`,
  searchIndex: "/search-index.json",
  bookAnchor: (book: number) => `/diwan#book-${book}`,
  chapterAnchor: (book: number, chapter: number) =>
    `/diwan#chapter-${book}-${chapter}`,
} as const

export const anchors = {
  book: (book: number) => `book-${book}`,
  chapter: (book: number, chapter: number) => `chapter-${book}-${chapter}`,
  timelineEpisode: (episode: number) => `episode-${episode}`,
} as const
