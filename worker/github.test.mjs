import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { deletePost, publishPost } from "./github.ts"

const repo = "devy1540/devy1540.github.io"
const draft = { id: "081c2ead-e1b0-4aa5-a705-fdd6229ad8b3", revision: 1, slug: "my-post" }
const path = "content/posts/ko/my-post.md"
const raw = "# 한글 글 제목\n\n안녕하세요. 👋\n"
const sha = createHash("sha1").update(`blob ${Buffer.byteLength(raw)}\0${raw}`).digest("hex")
const token = "fake-local-test-token"
const publish = (extra = {}, body = raw) => publishPost(token, { ...draft, ...extra }, body)

function github(t, filename = path) {
  const writes = []
  const commits = new Map()
  const refs = new Map()
  const pulls = []
  const blobs = new Map()
  const state = { writes, pulls, refs, blobs, commits, main: "main1", failAfter: "", merge: "success" }
  const missing = () => Response.json({ message: "not found" }, { status: 404 })
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.headers.Authorization, "Bearer " + token)
    assert.equal(options.redirect, "error")
    const parsed = new URL(url)
    assert.equal(parsed.origin, "https://api.github.com")
    const route = parsed.pathname.replace("/repos/" + repo, "")
    const body = options.body && JSON.parse(options.body)
    function write(result) {
      writes.push({ route, body })
      if (state.failAfter === route) {
        state.failAfter = ""
        throw new Error(token)
      }
      return Response.json(result)
    }
    if (route === "/commits/main") return Response.json({ sha: state.main, commit: { tree: { sha: "tree-main" } } })
    if (route.startsWith("/commits/")) return Response.json(commits.get(route.slice("/commits/".length)))
    if (route === "/contents/" + filename) {
      const oid = blobs.get(parsed.searchParams.get("ref"))
      const content = Buffer.from('---\ntitle: "원문"\ndate: "2025-01-01"\n---\n\n본문').toString("base64")
      return oid ? Response.json({ sha: oid, type: "file", path: filename, encoding: "base64", content }) : missing()
    }
    if (route.startsWith("/git/ref/heads/")) {
      const oid = refs.get(route.slice("/git/ref/heads/".length))
      return oid ? Response.json({ object: { sha: oid } }) : missing()
    }
    if (route === "/git/trees") return write({ sha: "new-tree" })
    if (route === "/git/commits") {
      const oid = "commit" + commits.size
      const entry = writes.at(-1).body.tree[0]
      const payload = entry.content
      const blob = entry.sha === null ? blobs.get(state.main)
        : createHash("sha1").update(`blob ${Buffer.byteLength(payload)}\0${payload}`).digest("hex")
      const status = entry.sha === null ? "removed" : blobs.has(state.main) ? "modified" : "added"
      commits.set(oid, { parents: [{ sha: state.main }], files: [{ filename: entry.path, sha: blob, status }] })
      return write({ sha: oid })
    }
    if (route === "/git/refs") {
      refs.set(body.ref.slice("refs/heads/".length), body.sha)
      return write({})
    }
    if (route.startsWith("/compare/")) {
      const commit = commits.get(route.split("...")[1])
      return Response.json({ ahead_by: 1, merge_base_commit: commit.parents[0], files: commit.files })
    }
    if (route === "/pulls" && !body) {
      return Response.json(pulls.filter(p => "devy1540:" + p.head.ref === parsed.searchParams.get("head")))
    }
    if (route.startsWith("/pulls/")) return Response.json(pulls[Number(route.split("/")[2]) - 1])
    if (route === "/pulls") {
      const pull = {
        number: pulls.length + 1, state: "open", node_id: "P" + pulls.length, merged_at: null, auto_merge: null,
        head: { repo: { full_name: repo }, ref: body.head, sha: refs.get(body.head) }, base: { ref: body.base },
      }
      pulls.push(pull)
      return write(pull)
    }
    if (route === "/graphql") {
      if (state.merge === "error") return write({ errors: [{ message: token }] })
      const pull = pulls.find(p => p.node_id === body.variables.input.pullRequestId)
      pull.auto_merge = { merge_method: "squash" }
      return write({ data: { enablePullRequestAutoMerge: { pullRequest: { merged: false, autoMergeRequest: {} } } } })
    }
    assert.fail("허용되지 않은 GitHub 경로 " + route)
  })
  return state
}

test("검증한 글 하나만 발행하고 해당 커밋에 squash 자동 병합을 요청한다", async t => {
  const { writes } = github(t)
  const result = await publish()
  assert.deepEqual(result, { slug: draft.slug, sha, url: `https://github.com/${repo}/pull/1`, autoMerge: true, merged: false })
  assert.deepEqual(writes.map(w => w.route), ["/git/trees", "/git/commits", "/git/refs", "/pulls", "/graphql"])
  const [tree, commit, ref, pr, merge] = writes.map(w => w.body)
  assert.deepEqual(tree, { base_tree: "tree-main", tree: [{ path, mode: "100644", type: "blob", content: raw }] })
  assert.deepEqual(commit.parents, ["main1"])
  assert.equal(pr.base, "main")
  assert.equal(ref.ref, "refs/heads/" + pr.head)
  assert.match(pr.title, /^docs\(blog\): .*글 발행$/)
  assert.match(pr.body, /## 목적.*## 내용\(의도 포함\).*## 성공기준/s)
  assert.equal(merge.variables.input.expectedHeadOid, ref.sha)
  assert.equal(merge.variables.input.mergeMethod, "SQUASH")
  assert.equal(merge.variables.input.pullRequestId, "P0")
  assert.ok(!JSON.stringify(writes).includes(draft.id))
})

for (const route of ["/git/refs", "/pulls"]) {
  test(`${route} 응답 유실 후 같은 브랜치와 PR을 재사용한다`, async t => {
    const state = github(t)
    state.failAfter = route
    await assert.rejects(publish(), /연결하지 못했습니다/)
    const result = await publish()
    assert.deepEqual(await publish({ publication: result }), result)
    assert.equal(state.refs.size, 1)
    assert.equal(state.commits.size, 1)
    assert.equal(state.pulls.length, 1)
    assert.equal(state.writes.filter(w => w.route === "/graphql").length, 1)
  })
}

test("자동 병합 실패 시 PR 주소를 보존하고 같은 내용의 재시도만 허용한다", async t => {
  const state = github(t)
  state.merge = "error"
  const publication = await publish()
  assert.equal(publication.autoMerge, false)
  assert.equal(publication.url, `https://github.com/${repo}/pull/1`)
  assert.ok(!JSON.stringify(publication).includes(token))
  await assert.rejects(publish({ publication, revision: 2 }, "새 글"), /이전 발행 PR/)
  state.merge = "success"
  state.failAfter = "/graphql"
  assert.deepEqual(await publish({ publication }), publication)
  assert.ok((await publish({ publication, revision: 2 })).autoMerge)
  assert.equal(state.pulls.length, 1)
})

test("기존 파일, 경로 탈출, 다른 파일이 섞인 브랜치를 거절한다", async t => {
  const state = github(t)
  state.blobs.set(state.main, sha)
  await assert.rejects(publish(), /이미 사용 중/)
  await assert.rejects(publish({ slug: "../other" }), /글 주소/)
  assert.equal(state.writes.length, 0)
  state.blobs.clear()
  state.failAfter = "/git/refs"
  await assert.rejects(publish())
  state.commits.get("commit0").files.push({ filename: "src/other.ts" })
  await assert.rejects(publish(), /변경 내용/)
  assert.equal(state.pulls.length, 0)
})

test("병합된 글은 동일 요청을 복구하고 외부 변경이 없을 때만 수정한다", async t => {
  const state = github(t)
  const publication = await publish()
  Object.assign(state.pulls[0], { state: "closed", merged_at: "2026-12-30" })
  state.main = "main2"
  state.blobs.set(state.main, sha)
  assert.ok((await publish()).merged)
  assert.equal(state.pulls.length, 1)
  await assert.rejects(publish({ publication, slug: "other" }), /주소는 변경/)
  state.blobs.set(state.main, "external-edit")
  await assert.rejects(publish({ publication, revision: 2 }, "수정"), /덮어쓰지/)
  state.blobs.delete(state.main)
  await assert.rejects(publish({ publication, revision: 2 }, "수정"), /삭제/)
  state.blobs.set(state.main, sha)
  const next = await publish({ publication, revision: 2 }, "수정")
  assert.equal(next.url, `https://github.com/${repo}/pull/2`)
  assert.notEqual(next.sha, sha)
  assert.deepEqual(await publish({ publication: next, revision: 2 }, "수정"), next)
  state.main = "main3"
  state.blobs.set(state.main, "concurrent-edit")
  await assert.rejects(publish({ publication: next, revision: 2 }, "수정"), /변경되었습니다/)
})

test("닫힌 PR은 같은 버전으로 다시 열지 않고 새 버전으로만 재시도한다", async t => {
  const state = github(t)
  const publication = await publish()
  state.pulls[0].state = "closed"
  await assert.rejects(publish({ publication }), /PR이 닫혔습니다/)
  const next = await publish({ revision: 2, publication }, "새 버전")
  assert.equal(next.url, `https://github.com/${repo}/pull/2`)
})

test("변경된 경로, 예상하지 않은 브랜치와 PR 취소 이후의 외부 수정을 차단한다", async t => {
  const state = github(t)
  const publication = await publish()
  const first = state.pulls[0]
  first.head.repo.full_name = "other/repo"
  await assert.rejects(publish({ publication }), /저장소/)
  first.head.repo.full_name = repo
  first.state = "closed"
  state.main = "main2"
  state.blobs.set(state.main, "unrelated")
  await assert.rejects(publish({ revision: 2, publication }), /덮어쓰지/)
  assert.equal(state.pulls.length, 1)
})

for (const language of ["ko", "en"]) {
  test(`${language} 글만 삭제하는 PR을 생성하고 재요청해도 같은 PR을 반환한다`, async t => {
    const filename = `content/posts/${language}/my-post.md`
    const state = github(t, filename)
    const target = { language, slug: draft.slug, sha }
    state.blobs.set(state.main, "a".repeat(40))
    await assert.rejects(deletePost(token, target), /원문이 변경/)
    await assert.rejects(deletePost(token, { ...target, slug: "../other" }), /글 주소/)
    assert.equal(state.writes.length, 0)
    state.blobs.set(state.main, sha)
    const result = await deletePost(token, target)
    assert.ok(result.autoMerge)
    assert.deepEqual(state.writes[0].body.tree, [{ path: filename, mode: "100644", type: "blob", sha: null }])
    assert.equal(state.writes[3].body.base, "main")
    assert.match(state.writes[3].body.title, /글 삭제$/)
    assert.equal(state.writes[4].body.variables.input.expectedHeadOid, state.pulls[0].head.sha)
    assert.deepEqual(await deletePost(token, target), result)
    assert.equal(state.pulls.length, 1)
    state.commits.get("commit0").files.push({ filename: "unrelated.md", status: "removed" })
    await assert.rejects(deletePost(token, target), /변경 내용/)
  })

  test(`기존 ${language} 글의 첫 수정과 후속 발행은 원래 언어와 경로를 사용한다`, async t => {
    const filename = `content/posts/${language}/my-post.md`
    const state = github(t, filename)
    const source = { slug: draft.slug, language, sha: "original" }
    state.blobs.set(state.main, "concurrent")
    await assert.rejects(publish({ source }), /덮어쓰지/)
    state.blobs.clear()
    await assert.rejects(publish({ source }), /삭제/)
    state.blobs.set(state.main, source.sha)
    await assert.rejects(publish({ source: { ...source, language: "../src" } }), /언어/)
    assert.equal(state.writes.length, 0)
    const first = await publish({ source })
    assert.equal(state.writes[0].body.tree[0].path, filename)
    assert.match(state.pulls[0].head.ref, /^writer\//)
    Object.assign(state.pulls[0], { state: "closed", merged_at: "2026-12-30" })
    state.main = "main2"
    state.blobs.set(state.main, first.sha)
    const next = await publish({ source, publication: first, revision: 2 }, "두 번째 수정")
    assert.notEqual(next.sha, first.sha)
    assert.equal(state.pulls.length, 2)
  })
}
