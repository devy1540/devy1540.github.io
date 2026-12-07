// Dates of significant, reviewed page-content changes. Never use the build clock.
// The same change was published in both languages.
export const PAGE_UPDATED: Readonly<Partial<Record<string, string>>> = {
  "/": "2026-12-07", // Added the LGTM migration reading guide.
  "/tags/": "2026-10-28", // Filter links now use document fragments.
  "/series/": "2026-10-28",
}
