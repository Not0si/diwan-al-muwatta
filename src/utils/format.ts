/**
 * Formats an Arabic count with the correct grammatical form.
 *
 * @example formatPlural(4, "حديث واحد", "حديثان", "أحاديث", "حديثًا") // "4 أحاديث"
 */
export function formatPlural(
  count: number,
  singular: string,
  dual: string,
  plural: string,
  elevenPlus: string
): string {
  if (count === 0) return `${count} ${plural}`
  if (count === 1) return singular
  if (count === 2) return dual
  if (count >= 3 && count <= 10) return `${count} ${plural}`
  return `${count} ${elevenPlus}`
}

/** Western numerals, no grouping — matches the rest of the index. */
export function formatNumber(value: number | null | undefined): string {
  return value == null
    ? ""
    : value.toLocaleString("en-US", { useGrouping: false })
}
