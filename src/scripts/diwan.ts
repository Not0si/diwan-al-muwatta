import { countBooks, countChapters } from "@/lib/format"
import { normalizeArabic } from "@/lib/text"

const searchInput = document.getElementById(
  "diwan-search"
) as HTMLInputElement | null
const clearButton = document.getElementById("diwan-clear")
const statusEl = document.getElementById("diwan-status")
const emptyEl = document.getElementById("diwan-empty")
const resetButton = document.getElementById("diwan-empty-reset")
const toolbar = document.getElementById("diwan-toolbar")
const panels = Array.from(
  document.querySelectorAll<HTMLDetailsElement>("details.book-panel")
)
const filterButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-book-filter]")
)

let activeBook = "all"

/* ---------- Sticky toolbar state ---------- */
if (toolbar) {
  const header = document.getElementById("site-header")
  const updateStuck = () => {
    const headerHeight = header?.offsetHeight ?? 0
    const isStuck = toolbar.getBoundingClientRect().top <= headerHeight + 1
    toolbar.classList.toggle("is-stuck", isStuck)
  }
  updateStuck()
  window.addEventListener("scroll", updateStuck, { passive: true })
  window.addEventListener("resize", updateStuck)
}

/* ---------- Filtering ---------- */
const applyFilter = () => {
  const rawQuery = searchInput?.value ?? ""
  const query = normalizeArabic(rawQuery)
  let visibleBooks = 0
  let visibleChapters = 0

  for (const panel of panels) {
    const bookNumber = panel.dataset.book ?? ""
    const bookTitle = panel.dataset.title ?? ""
    const chapterEls = Array.from(
      panel.querySelectorAll<HTMLLIElement>("li.chapter")
    )

    const bookFilterMatches = activeBook === "all" || activeBook === bookNumber
    const bookTitleMatches = query === "" || bookTitle.includes(query)

    let shownChapters = 0
    for (const chapter of chapterEls) {
      const chapterTitle = chapter.dataset.title ?? ""
      const matches =
        query === "" || bookTitleMatches || chapterTitle.includes(query)
      chapter.classList.toggle("is-hidden", !matches)
      if (matches) shownChapters++
    }

    const showPanel =
      bookFilterMatches &&
      (query === "" || bookTitleMatches || shownChapters > 0)

    panel.classList.toggle("is-hidden", !showPanel)

    if (showPanel) {
      visibleBooks++
      visibleChapters += shownChapters
      if (query !== "") panel.open = true
    }
  }

  const isFiltering = query !== "" || activeBook !== "all"

  if (statusEl) {
    if (!isFiltering) statusEl.textContent = ""
    else if (visibleBooks === 0) statusEl.textContent = "لا توجد نتائج مطابقة"
    else
      statusEl.textContent = `عرض ${countChapters(visibleChapters)} في ${countBooks(visibleBooks)}`
  }

  emptyEl?.classList.toggle("is-visible", isFiltering && visibleBooks === 0)
}

searchInput?.addEventListener("input", applyFilter)

searchInput?.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && searchInput.value) {
    event.preventDefault()
    searchInput.value = ""
    applyFilter()
  }
})

const resetFilters = () => {
  if (searchInput) searchInput.value = ""
  activeBook = "all"
  filterButtons.forEach((button) => {
    const isActive = button.dataset.bookFilter === "all"
    button.classList.toggle("is-active", isActive)
    button.setAttribute("aria-pressed", String(isActive))
  })
  applyFilter()
}

clearButton?.addEventListener("click", () => {
  if (!searchInput) return
  searchInput.value = ""
  searchInput.focus()
  applyFilter()
})

resetButton?.addEventListener("click", () => {
  resetFilters()
  searchInput?.focus()
})

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeBook = button.dataset.bookFilter ?? "all"
    filterButtons.forEach((other) => {
      const isActive = other === button
      other.classList.toggle("is-active", isActive)
      other.setAttribute("aria-pressed", String(isActive))
    })
    applyFilter()
  })
})

/* ---------- Expand / collapse all ---------- */
document.getElementById("expand-all")?.addEventListener("click", () => {
  panels.forEach((panel) => {
    if (!panel.classList.contains("is-hidden")) panel.open = true
  })
})

document.getElementById("collapse-all")?.addEventListener("click", () => {
  panels.forEach((panel) => {
    if (!panel.classList.contains("is-hidden")) panel.open = false
  })
})

/* ---------- "/" focuses the local filter ---------- */
document.addEventListener("keydown", (event) => {
  const target = event.target as HTMLElement | null
  const isTyping =
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    Boolean(target?.isContentEditable)

  if (
    event.key === "/" &&
    !isTyping &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !document.querySelector("dialog[open]")
  ) {
    event.preventDefault()
    searchInput?.focus()
  }
})

/* ---------- Deep links (#book-N / #chapter-B-C) ---------- */
let targetTimer: number | undefined

const openFromHash = () => {
  const hash = decodeURIComponent(window.location.hash.slice(1))
  if (!hash) return

  const target = document.getElementById(hash)
  if (!target) return

  if (target.classList.contains("is-hidden")) {
    resetFilters()
  }

  const panel = target.closest<HTMLDetailsElement>("details.book-panel")
  if (panel) panel.open = true

  target.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
    block: "start",
  })

  target.classList.add("is-target")
  window.clearTimeout(targetTimer)
  targetTimer = window.setTimeout(() => {
    target.classList.remove("is-target")
  }, 2400)
}

openFromHash()
window.addEventListener("hashchange", openFromHash)
