import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import test from "node:test"
import sharp from "sharp"
import defaults from "../content/settings.json" with { type: "json" }
import { publishSettings, readSettings, repository } from "./github.ts"

const settings = { ...defaults, image: "" }
const changed = { ...settings, name: settings.name === "테스트" ? "새 이름" : "테스트" }
const blob = bytes => createHash("sha1").update(`blob ${Buffer.byteLength(bytes)}\0`).update(bytes).digest("hex")
const jpeg = await sharp("public/og-image.png").jpeg().toBuffer()
const upload = jpeg.toString("base64")

function fixture(current = settings) {
  const raw = JSON.stringify(current)
  const version = blob(raw)
  const state = { writes: [], files: [], pulls: [], version }
  state.api = async (path, body) => {
    if (body) state.writes.push(path)
    if (path === "/commits/main") return { sha: "main", commit: { tree: { sha: "tree" } } }
    if (path === "/contents/content/settings.json?ref=main") {
      return { type: "file", path: "content/settings.json", encoding: "base64", content: Buffer.from(raw).toString("base64"), sha: version }
    }
    if (path === "/contents/public/og-share.jpg?ref=main") return current.image ? { type: "file", sha: current.image } : null
    if (path.startsWith("/pulls?")) return state.pulls.filter(pr => path.includes(":" + pr.head.ref + "&"))
    if (path.startsWith("/git/ref/")) return null
    if (path === "/git/blobs") {
      assert.equal(body.encoding, "base64")
      return { sha: blob(Buffer.from(body.content, "base64")) }
    }
    if (path === "/git/trees") {
      state.files = body.tree.map(entry => ({
        filename: entry.path, sha: entry.sha ?? (entry.content ? blob(entry.content) : current.image),
        status: entry.sha === null ? "removed" : entry.content || current.image ? "modified" : "added",
      }))
      state.raw = body.tree[0].content
      return { sha: "new-tree" }
    }
    if (path === "/git/commits") return { sha: "commit" }
    if (path === "/git/refs") return {}
    if (path === "/compare/main...commit") return { files: state.files, ahead_by: 1, merge_base_commit: { sha: "main" } }
    if (path === "/pulls") {
      assert.match(body.body, /## 목적.*## 내용\(의도 포함\).*## 성공기준/s)
      const pull = { number: state.pulls.length + 1, state: "open", base: { ref: "main" },
        head: { sha: "commit", ref: body.head, repo: { full_name: repository } }, auto_merge: {} }
      state.pulls.push(pull)
      return pull
    }
    assert.fail(path)
  }
  return state
}

test("설정과 검증한 이미지를 하나의 PR에 담고 같은 요청은 재사용한다", async () => {
  const state = fixture()
  assert.deepEqual(await readSettings(state.api), { settings, version: state.version })
  const request = { settings: changed, upload, version: state.version }
  const result = await publishSettings(state.api, request)
  assert.equal(result.autoMerge, true)
  assert.deepEqual(JSON.parse(state.raw), { ...changed, image: blob(jpeg) })
  assert.deepEqual(state.files.map(f => f.filename), ["content/settings.json", "public/og-share.jpg"])
  assert.deepEqual(await publishSettings(state.api, request), result)
  assert.equal(state.pulls.length, 1)
  state.files.push({ filename: "unexpected" })
  await assert.rejects(publishSettings(state.api, request), { status: 409 })
})

test("이미지 복원은 업로드 파일만 지우며 닫힌 PR은 다시 사용하지 않는다", async () => {
  const state = fixture({ ...settings, image: blob(jpeg) })
  const request = { settings: changed, version: state.version }
  await publishSettings(state.api, request)
  assert.deepEqual(state.files.map(f => f.status), ["modified", "removed"])
  state.pulls[0].state = "closed"
  await publishSettings(state.api, request)
  assert.equal(state.pulls.length, 2)
})

test("다른 버전과 허용하지 않은 설정 또는 이미지는 저장 전에 차단한다", async () => {
  const { api, version, writes } = fixture()
  for (const invalid of [
    { version: "stale" }, { upload: "YQ==" }, { upload: 123 },
    { settings: { ...changed, url: "https://example.org" } },
    { settings: { ...changed, image: "f".repeat(40) } },
    { settings: { ...changed, en: { ...changed.en, title: "" } } },
  ]) {
    await assert.rejects(publishSettings(api, { settings: changed, version, ...invalid }), e => [400, 409].includes(e.status))
  }
  assert.deepEqual(writes, [])
})
