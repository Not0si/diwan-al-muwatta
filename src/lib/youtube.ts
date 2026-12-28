export const PLAYLIST_URL =
  "https://www.youtube.com/playlist?list=PL1N7o8_a8ugtYN75lUB6ExYHiKXVbHxAV"

/**
 * Appends a YouTube timestamp (`t=<seconds>s`) to a watch URL,
 * preserving any existing query parameters.
 */
export function buildTimestampUrl(url: string, totalSeconds: number): string {
  if (!url) return ""

  try {
    const parsed = new URL(url)
    parsed.searchParams.set("t", `${Math.max(0, Math.floor(totalSeconds))}s`)
    return parsed.toString()
  } catch {
    return ""
  }
}

/** Extracts the video id from a watch / youtu.be / embed URL. */
export function getYouTubeId(url: string): string {
  if (!url) return ""

  try {
    const parsed = new URL(url)
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.replace(/^\//, "")
    }
    if (parsed.pathname.startsWith("/embed/")) {
      return parsed.pathname.split("/")[2] ?? ""
    }
    return parsed.searchParams.get("v") ?? ""
  } catch {
    return ""
  }
}

/**
 * Privacy-friendly embed URL — only used as a graceful fallback when the
 * YouTube IFrame Player API cannot be loaded.
 */
export function buildEmbedUrl(youtubeId: string, start = 0): string {
  const params = new URLSearchParams({
    autoplay: "1",
    rel: "0",
    modestbranding: "1",
    playsinline: "1",
  })
  if (start > 0) params.set("start", String(Math.floor(start)))
  return `https://www.youtube-nocookie.com/embed/${youtubeId}?${params.toString()}`
}
