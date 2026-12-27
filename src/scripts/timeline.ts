import { formatNumber } from "@/lib/format"
import { highlightSegments } from "@/lib/highlight"
import { normalizeArabic } from "@/lib/text"

type Scope = "all" | "detail" | "book" | "chapter" | "episode"

const searchInput = document.getElementById(
  "timeline-search"
) as HTMLInputElement | null
const clearButton = document.getElementById("timeline-clear")
const resetButton = document.getElementById("timeline-empty-reset")
const statusEl = document.getElementById("timeline-status")
const emptyEl = document.getElementById("timeline-empty")
const toolbar = document.getElementById("timeline-toolbar")
const scopeButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-scope]")
)
const episodeEls = Array.from(
  document.querySelectorAll<HTMLElement>(".episode")
)
const rowEls = Array.from(document.querySelectorAll<HTMLElement>(".entry-row"))
const totalRows = rowEls.length

let scope: Scope = "all"

/* ---------- Sticky toolbar state ---------- */
if (toolbar) {
  const header = document.getElementById("site-header")
  const updateStuck = () => {
    const headerHeight = header?.offsetHeight ?? 0
    toolbar.classList.toggle(
      "is-stuck",
      toolbar.getBoundingClientRect().top <= headerHeight + 1
    )
  }
  updateStuck()
  window.addEventListener("scroll", updateStuck, { passive: true })
  window.addEventListener("resize", updateStuck)
}

/* ---------- Highlighting ---------- */
const originalText = new Map<HTMLElement, string>()
const textEls = Array.from(
  document.querySelectorAll<HTMLElement>(".entry-row__text")
)
textEls.forEach((el) => originalText.set(el, el.textContent ?? ""))

const paintHighlight = (el: HTMLElement, rawQuery: string) => {
  const original = originalText.get(el) ?? ""
  const segments = highlightSegments(original, rawQuery)
  const hasHighlights = segments.some((segment) => segment.highlight)

  if (!hasHighlights) {
    if (el.childElementCount > 0) el.textContent = original
    return
  }

  const fragment = document.createDocumentFragment()
  segments.forEach((segment) => {
    if (segment.highlight) {
      const mark = document.createElement("mark")
      mark.textContent = segment.text
      fragment.append(mark)
    } else {
      fragment.append(document.createTextNode(segment.text))
    }
  })
  el.replaceChildren(fragment)
}

/* ---------- Filtering ---------- */
const applyFilter = () => {
  const rawQuery = searchInput?.value ?? ""
  const query = normalizeArabic(rawQuery)
  const isSearching = query.length > 0
  let visibleRows = 0

  for (const episode of episodeEls) {
    const rows = episode.querySelectorAll<HTMLElement>(".entry-row")
    let episodeHasRows = false

    rows.forEach((row) => {
      let matches = !isSearching

      if (isSearching) {
        const target =
          scope === "all" ? (row.dataset.all ?? "") : (row.dataset[scope] ?? "")
        matches = target.includes(query)
      }

      row.classList.toggle("is-hidden", !matches)

      if (matches) {
        episodeHasRows = true
        visibleRows++
        const textEl = row.querySelector<HTMLElement>(".entry-row__text")
        if (textEl) paintHighlight(textEl, isSearching ? rawQuery : "")
      }
    })

    const showEpisode = !isSearching || episodeHasRows
    episode.classList.toggle("is-hidden", !showEpisode)
  }

  if (statusEl) {
    if (isSearching) {
      statusEl.textContent =
        visibleRows === 0
          ? "لا توجد نتائج مطابقة"
          : `عرض ${formatNumber(visibleRows)} من ${formatNumber(totalRows)} سطرًا`
    } else {
      statusEl.textContent = ""
    }
  }

  emptyEl?.classList.toggle("is-visible", isSearching && visibleRows === 0)
}

searchInput?.addEventListener("input", applyFilter)

searchInput?.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && searchInput.value) {
    event.preventDefault()
    searchInput.value = ""
    applyFilter()
  }
})

scopeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    scope = (button.dataset.scope ?? "all") as Scope
    scopeButtons.forEach((other) => {
      const active = other === button
      other.classList.toggle("is-active", active)
      other.setAttribute("aria-pressed", String(active))
    })
    applyFilter()
    searchInput?.focus()
  })
})

clearButton?.addEventListener("click", () => {
  if (!searchInput) return
  searchInput.value = ""
  applyFilter()
  searchInput.focus()
})

resetButton?.addEventListener("click", () => {
  if (!searchInput) return
  searchInput.value = ""
  scope = "all"
  scopeButtons.forEach((button) => {
    const active = button.dataset.scope === "all"
    button.classList.toggle("is-active", active)
    button.setAttribute("aria-pressed", String(active))
  })
  applyFilter()
  searchInput.focus()
})

/* ---------- "/" focuses the local search ---------- */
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
