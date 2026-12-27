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
