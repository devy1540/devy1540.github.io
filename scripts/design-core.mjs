import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

// Only the approved public assets go into the product snapshot. Builds stay offline.
const targets = {
  "catalog.ts": "src/circular-geometric/catalog.ts",
  "core-color.md": "docs/design-system/core-color.md",
  "core-typography.md": "docs/design-system/core-typography.md",
  "core-spacing.md": "docs/design-system/core-spacing.md",
  "core.css": "src/circular-geometric/core.css",
  "assets/signature.svg": "src/circular-geometric/signature.svg",
  "assets/content-marker.svg": "src/circular-geometric/content-marker.svg",
  "circular-geometric.md": "docs/design-system/circular-geometric.md",
}
const lock = "src/circular-geometric/snapshot.json"
const [mode, repo] = process.argv.slice(2)
const update = mode === "sync"
assert((update && repo) || (mode === "check" && !repo), "Use sync <profile repo> or check")
const files = Object.entries(targets).map(([source, target]) => {
  const input = update ? join(repo, "assets/design-system", source) : target
  return { source, target, data: readFileSync(input) }
})
const manifest = {
  repository: "devy1540/devy1540",
  directory: "assets/design-system",
  sha256: Object.fromEntries(files.map(({ source, data }) =>
    [source, createHash("sha256").update(data).digest("hex")])),
}
if (update) {
  mkdirSync("src/circular-geometric", { recursive: true })
  for (const { target, data } of files) writeFileSync(target, data)
  writeFileSync(lock, JSON.stringify(manifest, null, 2) + "\n")
} else {
  assert.deepEqual(manifest, JSON.parse(readFileSync(lock, "utf8")),
    "Circular Geometric changed. Update devy1540/devy1540 first, then run pnpm design:sync <profile repo>.")
}
console.log("Circular Geometric · " + mode + " · " + files.length + " files")
