// @ts-check
import { defineConfig } from "astro/config"

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // The site is a fully static build: data fetching happens at build time
  // and every interactive feature is a progressive enhancement.
  output: "static",
  devToolbar: { enabled: false },
})
