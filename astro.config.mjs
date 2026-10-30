// @ts-check
import { defineConfig } from "astro/config";

// GitHub Pages: the deploy workflow sets SITE and BASE_PATH from the repo.
// Once the lplinc domain is bought, set SITE to it and BASE_PATH to "/".
export default defineConfig({
  site: process.env.SITE ?? "https://lolziispolzi.github.io",
  base: process.env.BASE_PATH ?? "/",
  trailingSlash: "ignore",
  // Scope as a class so a `class` passed to a child component carries the parent's styles.
  scopedStyleStrategy: "class",
});
