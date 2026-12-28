/**
 * Minimal loader for the YouTube IFrame Player API.
 * The API script is fetched lazily — only after the visitor presses play —
 * so no YouTube code or cookies load on page view.
 */

export interface YTPlayerLike {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  getCurrentTime(): number
  getPlayerState(): number
  destroy?(): void
  getIframe?(): HTMLIFrameElement
}

export interface YTPlayerEvent {
  target: YTPlayerLike
  data: number
}

export interface YTPlayerVars {
  autoplay?: 0 | 1
  start?: number
  rel?: 0 | 1
  modestbranding?: 0 | 1
  playsinline?: 0 | 1
  origin?: string
  controls?: 0 | 1
  enablejsapi?: 0 | 1
}

export interface YTPlayerOptions {
  videoId: string
  host?: string
  playerVars?: YTPlayerVars
  events?: {
    onReady?: (event: YTPlayerEvent) => void
    onStateChange?: (event: YTPlayerEvent) => void
    onError?: (event: YTPlayerEvent) => void
  }
}

export interface YTNamespace {
  Player: new (
    target: HTMLElement | string,
    options: YTPlayerOptions
  ) => YTPlayerLike
  PlayerState: {
    UNSTARTED: number
    ENDED: number
    PLAYING: number
    PAUSED: number
    BUFFERING: number
    CUED: number
  }
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

const IFRAME_API_URL = "https://www.youtube.com/iframe_api"

let pending: Promise<YTNamespace> | null = null

export function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)

  pending ??= new Promise<YTNamespace>((resolve, reject) => {
    let settled = false

    const finish = (namespace: YTNamespace) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      resolve(namespace)
    }

    const fail = (reason: string) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      pending = null
      reject(new Error(reason))
    }

    const timer = window.setTimeout(() => {
      fail("YouTube IFrame API timed out")
    }, 9000)

    // The API calls this global once it is ready. Chain any previous handler.
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      if (window.YT?.Player) finish(window.YT)
    }

    const script = document.createElement("script")
    script.src = IFRAME_API_URL
    script.async = true
    script.addEventListener("error", () => {
      fail("Failed to load the YouTube IFrame API")
    })
    script.addEventListener("load", () => {
      // Usually onYouTubeIframeAPIReady fires after load; resolve early if YT
      // is already available so callers never hang on a missed callback.
      if (window.YT?.Player) finish(window.YT)
    })
    document.head.append(script)
  })

  return pending
}
