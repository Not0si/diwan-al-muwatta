import { buildEmbedUrl } from "@/lib/youtube"
import {
  loadYouTubeIframeApi,
  type YTNamespace,
  type YTPlayerLike,
} from "@/lib/youtube-api"

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

/* ------------------------------------------------------------------ */
/* Facade player: nothing from YouTube loads until the visitor asks   */
/* ------------------------------------------------------------------ */

const player = document.querySelector<HTMLElement>("[data-player]")

if (player) {
  const frame = player.querySelector<HTMLElement>("[data-player-frame]")
  const facade = player.querySelector<HTMLButtonElement>("[data-player-play]")
  const youtubeId = player.dataset.youtubeId ?? ""
  const title = player.dataset.playerTitle ?? "مشغّل الدرس"
  const watchUrl = player.dataset.watchUrl ?? ""

  const rows = [...document.querySelectorAll<HTMLElement>("[data-entry-row]")]
  const nowBar = document.querySelector<HTMLElement>("[data-now-reading]")
  const nowTitle = document.querySelector<HTMLElement>("[data-now-title]")
  const nowTime = document.querySelector<HTMLElement>("[data-now-time]")

  let ytPlayer: YTPlayerLike | null = null
  let ytNamespace: YTNamespace | null = null
  let booting = false
  let blocked = false
  let queuedStart: number | null = null
  let ticker: number | null = null
  let activeRowId: string | null = null

  const scrollToPlayer = () => {
    player.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "center",
    })
  }

  /* ---- "now playing" entry indicator ------------------------------ */

  const clearActive = () => {
    if (activeRowId) {
      document
        .querySelector<HTMLElement>(".entry-row.is-playing")
        ?.classList.remove("is-playing")
    }
    activeRowId = null
    if (nowBar) nowBar.hidden = true
  }

  const setActive = (row: HTMLElement) => {
    if (activeRowId === row.id) return
    document
      .querySelector<HTMLElement>(".entry-row.is-playing")
      ?.classList.remove("is-playing")
    row.classList.add("is-playing")
    activeRowId = row.id
    if (nowBar && nowTitle && nowTime) {
      nowBar.hidden = false
      nowTitle.textContent = row.dataset.entryTitle ?? ""
      nowTime.textContent = row.dataset.time ?? ""
    }
  }

  const syncToTime = (seconds: number) => {
    const row = rows.find((item) => {
      const start = Number(item.dataset.start ?? 0)
      const end = Number(item.dataset.end ?? 0)
      return seconds >= start && seconds < end
    })
    if (row) setActive(row)
    else clearActive()
  }

  const startTicker = () => {
    if (ticker !== null) return
    ticker = window.setInterval(() => {
      if (!ytPlayer) return
      syncToTime(ytPlayer.getCurrentTime())
    }, 500)
  }

  const stopTicker = () => {
    if (ticker !== null) {
      window.clearInterval(ticker)
      ticker = null
    }
  }

  /* ---- Player bootstrap ------------------------------------------- */

  const showLoading = () => {
    if (!frame) return
    const status = document.createElement("div")
    status.className = "ep-player__loading"
    status.setAttribute("role", "status")
    status.innerHTML =
      '<span class="ep-player__spinner" aria-hidden="true"></span><span>جارٍ تحميل المشغّل…</span>'
    frame.replaceChildren(status)
  }

  const mountFallbackIframe = (start: number) => {
    if (!frame) return
    const iframe = document.createElement("iframe")
    iframe.src = buildEmbedUrl(youtubeId, start)
    iframe.title = title
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    iframe.allowFullscreen = true
    iframe.referrerPolicy = "strict-origin-when-cross-origin"
    frame.replaceChildren(iframe)
    iframe.focus()
  }

  /** Opens the watch page at the requested second in a new tab. */
  const openOnYouTube = (start: number) => {
    if (!watchUrl) return
    try {
      const url = new URL(watchUrl)
      if (start > 0) url.searchParams.set("t", `${Math.floor(start)}s`)
      window.open(url.toString(), "_blank", "noopener")
    } catch {
      window.open(watchUrl, "_blank", "noopener")
    }
  }

  /**
   * Some lesson videos disallow embedding (YouTube error 101 / 150).
   * Explain it and send the visitor to YouTube instead of a dead frame.
   */
  const showEmbedBlocked = () => {
    if (!frame) return
    blocked = true
    stopTicker()
    clearActive()
    ytPlayer = null
    ytNamespace = null
    player.classList.remove("is-live")

    const note = document.createElement("div")
    note.className = "ep-player__loading ep-player__blocked"
    note.setAttribute("role", "status")

    const strong = document.createElement("strong")
    strong.textContent = "هذا الدرس لا يسمح صاحبه بتشغيله داخل المواقع"
    const hint = document.createElement("span")
    hint.textContent = "يمكنك مشاهدته مباشرةً على يوتيوب."
    note.append(strong, hint)

    if (watchUrl) {
      const link = document.createElement("a")
      link.href = watchUrl
      link.target = "_blank"
      link.rel = "noopener"
      link.textContent = "مشاهدة الدرس على يوتيوب"
      note.append(link)
    }

    frame.replaceChildren(note)
  }

  const mountPlayer = (start: number) => {
    if (!frame || !ytNamespace) return
    const host = document.createElement("div")
    host.className = "ep-player__host"
    frame.replaceChildren(host)
    player.classList.add("is-live")

    ytPlayer = new ytNamespace.Player(host, {
      videoId: youtubeId,
      host: "https://www.youtube-nocookie.com",
      playerVars: {
        autoplay: 1,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: (event) => {
          ytPlayer = event.target
          if (start > 0) ytPlayer.seekTo(start, true)
          ytPlayer.playVideo()
          event.target.getIframe?.()?.focus()
        },
        onStateChange: (event) => {
          const state = event.data
          const playing = ytNamespace?.PlayerState.PLAYING
          const ended = ytNamespace?.PlayerState.ENDED
          const paused = ytNamespace?.PlayerState.PAUSED
          if (state === playing) startTicker()
          else if (state === paused) {
            stopTicker()
            if (ytPlayer) syncToTime(ytPlayer.getCurrentTime())
          } else if (state === ended) {
            stopTicker()
            clearActive()
          }
        },
        onError: (event) => {
          // 101 / 150: the owner disabled embedding for this video.
          if (event.data === 101 || event.data === 150) showEmbedBlocked()
        },
      },
    })
  }

  /**
   * Opens the player at `start` seconds. If the player is already mounted,
   * scrubs it in place (no iframe reload, no page navigation) and plays.
   */
  const openPlayerAt = (start: number) => {
    if (blocked) {
      openOnYouTube(start)
      return
    }
    if (ytPlayer) {
      ytPlayer.seekTo(start, true)
      ytPlayer.playVideo()
      return
    }
    if (booting) {
      queuedStart = start
      return
    }
    booting = true
    showLoading()
    loadYouTubeIframeApi()
      .then((namespace) => {
        ytNamespace = namespace
        booting = false
        const targetStart = queuedStart ?? start
        queuedStart = null
        mountPlayer(targetStart)
      })
      .catch(() => {
        booting = false
        queuedStart = null
        // Graceful fallback: a classic nocookie embed starting at the same point.
        mountFallbackIframe(start)
      })
  }

  facade?.addEventListener("click", () => {
    if (ytPlayer || booting) return
    openPlayerAt(0)
  })

  document
    .querySelectorAll<HTMLElement>("[data-player-jump]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        scrollToPlayer()
        openPlayerAt(0)
      })
    })

  // Timeline entry controls: time chips and play buttons scrub the player.
  document.addEventListener("click", (event) => {
    const trigger = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-seek]"
    )
    if (!trigger) return
    // Let modified clicks (new tab, copy link…) behave like normal links.
    if (
      event instanceof MouseEvent &&
      (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    )
      return
    const start = Number(trigger.dataset.seek ?? 0) || 0
    event.preventDefault()
    scrollToPlayer()
    openPlayerAt(start)
  })
}
