import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import postcss from "postcss"
import { reconcile, tokenFiles } from "./sync-design-tokens.mjs"

const current = readFileSync("src/circular-geometric/core.css", "utf8")
const manifest = JSON.parse(readFileSync("src/circular-geometric/snapshot.json", "utf8"))
const changed = current + "\n/* new token revision */\n"
const repo = "devy1540/devy1540.github.io"

test("the shared stylesheet defines only custom properties and keeps the blog contract", () => {
  const sheet = postcss.parse(current)
  const selectors = new Map()
  sheet.each(rule => {
    if (rule.type === "comment") return
    assert.equal(rule.type, "rule")
    assert([":root", ":root.dark"].includes(rule.selector))
    const names = selectors.get(rule.selector) ?? new Set()
    selectors.set(rule.selector, names)
    rule.each(decl => {
      if (decl.type === "comment") return
      assert.equal(decl.type, "decl")
      assert.match(decl.prop, /^--cg-[a-z0-9-]+$/)
      assert(!names.has(decl.prop) && decl.value.trim() && !decl.important)
      assert.doesNotMatch(decl.value, /url\s*\(/i)
      names.add(decl.prop)
    })
  })
  const shared = ["background", "foreground", "primary", "primary-foreground", "muted", "muted-foreground", "border"]
  for (const name of shared) assert(selectors.get(":root.dark")?.has("--cg-" + name), name)
  for (const name of [...shared, "font", "unit", "section-marker", "content-marker"]) {
    assert(selectors.get(":root")?.has("--cg-" + name), name)
  }
})

test("only core.css and its checksum change, without touching the remaining snapshot", () => {
  assert.equal(tokenFiles(current, manifest, current), null)
  assert.throws(() => tokenFiles("edited", manifest, changed))
  const files = tokenFiles(current, manifest, changed)
  assert.deepEqual(Object.keys(files), ["src/circular-geometric/core.css", "src/circular-geometric/snapshot.json"])
  const next = JSON.parse(files["src/circular-geometric/snapshot.json"])
  assert.equal(tokenFiles(changed, next, changed), null)
  assert.deepEqual({ ...next.sha256, "core.css": manifest.sha256["core.css"] }, manifest.sha256)
})

function scenario() {
  const s = { css: changed, pulls: [], merges: [], main: "base", tree: "tokens" }
  function api(path, method = "GET", body) {
    const revision = (s.css === changed ? "a" : "b").repeat(40)
    if (path === "devy1540/devy1540/commits?sha=main&path=assets/design-system/core.css&per_page=1") {
      return [{ sha: revision }]
    }
    if (path === "devy1540/devy1540/contents/assets/design-system/core.css?ref=" + revision) {
      return { type: "file", encoding: "base64", size: s.css.length, content: Buffer.from(s.css).toString("base64") }
    }
    assert(path.startsWith(repo + "/"))
    const key = method + " " + path.slice(repo.length + 1)
    if (key === "GET git/ref/heads/main") return { object: { sha: s.main } }
    if (key.startsWith("GET pulls?state=open")) return s.pulls.filter(p => p.state === "open")
    if (key.startsWith("GET pulls?state=all")) return s.pulls.filter(p => key.endsWith(":" + p.head.ref))
    if (key === "GET git/commits/base") return { tree: { sha: "root" } }
    if (key === "POST git/trees") {
      assert.equal(body.base_tree, "root")
      assert.deepEqual(body.tree.map(item => item.path), ["src/circular-geometric/core.css", "src/circular-geometric/snapshot.json"])
      return { sha: "tokens" }
    }
    if (key.startsWith("GET git/matching-refs/")) return []
    if (key === "POST git/commits") { s.message = body.message; return { sha: "head" } }
    if (key === "POST git/refs") { assert.match(body.ref, /^refs\/heads\/automation\/cg-/); return }
    if (key === "POST pulls") {
      const pr = { ...body, number: s.pulls.length + 1, user: { login: "devy1540" }, state: "open",
        head: { repo: { full_name: repo }, ref: body.head, sha: "head" }, base: { ref: "main", sha: "base" },
        html_url: "test-pr", mergeable_state: "clean" }
      s.pulls.push(pr)
      s.run = { event: "pull_request", path: ".github/workflows/ci.yml", head_repository: { full_name: repo },
        head_branch: body.head, head_sha: "head", status: "completed", conclusion: "success" }
      return pr
    }
    if (key === "GET git/commits/head") return { message: s.message, tree: { sha: s.tree }, parents: [{ sha: "base" }] }
    if (key.startsWith("GET actions/workflows/ci.yml/runs?")) return { workflow_runs: [s.run] }
    if (key === "GET pulls/1") {
      if (s.lateChange) s.css = current
      return s.pulls[0]
    }
    if (key === "PATCH pulls/1") { s.pulls[0].state = body.state; return }
    if (key === "PUT pulls/1/merge") { s.merges.push(body.sha); return { merged: true, sha: "merged" } }
    throw Error("Unexpected API call " + key)
  }
  s.sync = () => reconcile(api, "base", current, manifest)
  s.sync()
  return s
}

test("pending, failed, stale, or fork CI never merges, and recovery merges only the checked SHA", () => {
  const s = scenario()
  const success = s.run
  for (const wrong of [{ status: "in_progress" }, { conclusion: "failure" }, { head_sha: "older" },
    { event: "push" }, { head_repository: { full_name: "fork/repo" } }, { path: "other.yml" }]) {
    s.run = { ...success, ...wrong }
    s.sync()
  }
  assert.equal(s.pulls.length, 1)
  assert.deepEqual(s.merges, [])
  s.run = success
  s.sync()
  assert.deepEqual(s.merges, ["head"])
})

test("edits, conflicts, changed sources, and manual closure stop automatic merge", () => {
  const s = scenario()
  s.tree = "unrelated"
  assert.throws(s.sync, /exact token-only/)
  s.tree = "tokens"
  s.pulls[0].mergeable_state = "blocked"
  s.sync()
  s.pulls[0].mergeable_state = "clean"
  s.lateChange = true
  s.sync()
  s.sync()
  assert.equal(s.pulls[0].state, "closed")
  s.css = changed
  s.sync()
  assert.equal(s.pulls.length, 1)
  assert.deepEqual(s.merges, [])
})

test("new tokens supersede an old proposal without force-pushing", () => {
  const s = scenario()
  s.css += "/* revised */"
  s.sync()
  assert.deepEqual(s.pulls.map(pr => pr.state), ["closed", "open"])
  assert.deepEqual(s.merges, [])
})
