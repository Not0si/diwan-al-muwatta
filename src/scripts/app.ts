import { copyText } from "./clipboard"

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

const toast = document.getElementById("site-toast")
const toastInner = toast?.querySelector<HTMLElement>(".toast__inner")
let toastTimer: number | undefined

export function showToast(message: string) {
  if (!toast || !toastInner) return
  toastInner.textContent = message
  toast.classList.add("is-visible")
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible")
  }, 2200)
}

/* ------------------------------------------------------------------ */
/* Header: shadow on scroll + mobile navigation                        */
/* ------------------------------------------------------------------ */

const header = document.getElementById("site-header")
if (header) {
  const onScroll = () => {
    header.classList.toggle("is-stuck", window.scrollY > 6)
  }
  onScroll()
  window.addEventListener("scroll", onScroll, { passive: true })
}

const menuToggle = document.getElementById("menu-toggle")
const siteNav = document.getElementById("site-nav")

const setMenuOpen = (open: boolean) => {
  if (!menuToggle || !siteNav) return
  siteNav.classList.toggle("is-open", open)
  menuToggle.setAttribute("aria-expanded", String(open))
  menuToggle.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة")
}

if (menuToggle && siteNav) {
  menuToggle.addEventListener("click", () => {
    setMenuOpen(!siteNav.classList.contains("is-open"))
  })

  siteNav.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).closest("a")) setMenuOpen(false)
  })

  document.addEventListener("click", (event) => {
    const target = event.target as Node
    if (
      siteNav.classList.contains("is-open") &&
      !siteNav.contains(target) &&
      !menuToggle.contains(target)
    ) {
      setMenuOpen(false)
    }
  })

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
      setMenuOpen(false)
      menuToggle.focus()
    }
  })

  window
    .matchMedia("(min-width: 861px)")
    .addEventListener("change", (event) => {
      if (event.matches) setMenuOpen(false)
    })
}

/* ------------------------------------------------------------------ */
/* Platform-aware keyboard hint                                        */
/* ------------------------------------------------------------------ */

const uaPlatform =
  (
    navigator as Navigator & {
      userAgentData?: { platform?: string }
    }
  ).userAgentData?.platform ??
  navigator.userAgent ??
  ""
const isApple = /Mac|iPhone|iPad|iPod/i.test(uaPlatform)
document.querySelectorAll<HTMLElement>("[data-search-kbd]").forEach((hint) => {
  hint.textContent = isApple ? "⌘ K" : "Ctrl K"
})

/* ------------------------------------------------------------------ */
/* Delegated copy buttons ([data-copy-url] / [data-copy-current])      */
/* ------------------------------------------------------------------ */

let copyResetTimer: number | undefined

document.addEventListener("click", async (event) => {
  const button = (
    event.target as HTMLElement | null
  )?.closest<HTMLButtonElement>("[data-copy-url], [data-copy-current]")
  if (!button) return

  const url = button.hasAttribute("data-copy-current")
    ? window.location.href
    : (button.dataset.copyUrl ?? "")

  if (!url) return

  const copied = await copyText(url)
  if (!copied) {
    showToast("تعذّر نسخ الرابط")
    return
  }

  showToast(button.dataset.copyToast ?? "تم نسخ الرابط")
  button.classList.add("is-copied")
  window.clearTimeout(copyResetTimer)
  copyResetTimer = window.setTimeout(() => {
    button.classList.remove("is-copied")
  }, 1800)
})
