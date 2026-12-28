# 3. Check the JavaScript size inside the build

2026-12-28

**What we chose.** A small Vite plugin, [`js-budget.ts`](../../apps/web/vite/js-budget.ts), adds up the compressed size of every file the first screen needs. The build fails above 100 KB.

**Why.** The clues should appear in under two seconds on a mid-range phone. MapLibre, the map library, is about 390 KB with its worker, so importing it in the wrong place would make the first download several times bigger. The plugin uses the build's own record of which files load at the start, so it notices.

**What else we considered**

- **The `size-limit` package.** It is popular, but it finds files by name. If Vite split a new file out of the first download, we would have to remember to add it.
- **Lighthouse.** It measures real loading, but it's slower and its results vary between runs. It fits better in Milestone 4, alongside this check.

**Good to know.** The limit counts 1 KB as 1,000 bytes and measures gzip. CloudFront can also send Brotli, which is usually smaller, so real downloads should come in under the figure we check.
