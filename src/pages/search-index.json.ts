import type { APIRoute } from "astro"
import { buildSearchIndex } from "@/lib/search-index"
import { getSiteData } from "@/lib/site-data"

export const GET: APIRoute = async () => {
  const { books, episodes, timeline } = await getSiteData()
  const index = buildSearchIndex({ books, episodes, timeline })

  return new Response(JSON.stringify(index), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  })
}
