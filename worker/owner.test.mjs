import { test } from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { readFileSync } from "node:fs"
import worker from "./index.ts"

const origin = "https://dev.devy.dev"
const draft = { id: crypto.randomUUID(), title: "글", markdown: "테스트", slug: "my-first-post", tags: ["개발"],
  revision: 0, date: "2026-01-01", description: "테스트 요약" }

function setup(t) {
  const db = new DatabaseSync(":memory:")
  db.exec(readFileSync(new URL("schema.sql", import.meta.url), "utf8"))
  t.after(() => db.close())
  const DB = { prepare(sql) {
    const statement = db.prepare(sql)
    let args = []
    return {
      bind(...values) { args = values; return this },
      run: () => ({ meta: statement.run(...args) }),
      first: () => statement.get(...args),
      all: () => ({ results: statement.all(...args) }),
    }
  } }
  const github = { user: 50270201, requests: 0 }
  t.mock.method(globalThis, "fetch", async (url, options) => {
    github.requests++
    if (url === "https://github.com/login/oauth/access_token") {
      assert.ok(options.body.get("code_verifier"))
      assert.equal(options.body.get("client_secret"), "server-only")
      return Response.json({ access_token: "private-test-token", expires_in: 3600 })
    }
    assert.equal(options.headers.Authorization, "Bearer private-test-token")
    if (url === "https://api.github.com/user") return Response.json({ id: github.user, login: "devy1540" })
    if (new URL(url).pathname.endsWith("/contents/content/settings.json")) {
      const content = readFileSync(new URL("../content/settings.json", import.meta.url), "base64")
      return Response.json({ path: "content/settings.json", type: "file", sha: "a".repeat(40), encoding: "base64", content })
    }
    const file = new URL(url).pathname.match(/\/contents\/(content\/posts\/(ko|en)\/my-post.md)$/)
    if (file && options.method === "GET") {
      const raw = `---\ntitle: "${file[2]} 원문"\ndate: "2025-02-01"\nupdated: "2026-01-01"\ntags: ["코드"]\nseries: "블로그"\nseriesOrder: 3\n---\n\n원문입니다.\n`
      return Response.json({ path: file[1], type: "file", sha: "f".repeat(40), encoding: "base64", content: Buffer.from(raw).toString("base64") })
    }
    throw new Error("unexpected GitHub write")
  })
  const call = async (route, cookie = "", body, from = origin) => {
    const result = await worker.fetch(new Request(origin + "/__writer/" + route, {
      headers: { cookie, origin: from, "content-type": "application/json" },
      method: body ? "POST" : "GET", body: JSON.stringify(body),
    }), { DB, GITHUB_CLIENT_SECRET: "server-only" })
    assert.equal(result.headers.get("cache-control").includes("no-store"), true)
    assert.doesNotMatch([...result.headers].join("") + await result.clone().text(), /private-test-token|server-only/)
    return result
  }
  async function login(query = "write=1") {
    const start = await call("login?" + query)
    const redirect = new URL(start.headers.get("location"))
    assert.equal(redirect.origin, "https://github.com")
    assert.equal(redirect.searchParams.get("code_challenge_method"), "S256")
    assert.equal(redirect.searchParams.get("redirect_uri"), origin + "/__writer/callback")
    const callback = await call("callback?code=example&state=" + redirect.searchParams.get("state"),
      start.headers.get("set-cookie").split(";")[0])
    return callback
  }
  return { github, call, login, db }
}

test("임의의 state, 로그인 표시 쿠키, 같은 이름의 다른 계정으로는 로그인할 수 없다", async t => {
  const { call, login, github, db } = setup(t)
  assert.equal((await call("callback?code=test&state=wrong")).headers.get("location"), "/admin/?error=login")
  for (const route of ["settings", "drafts", "save", "publish", "edit", "delete-preview", "delete-post", "delete-draft"]) {
    const res = await call(route, "devy_signed_in=1", route === "drafts" ? undefined : draft)
    assert.equal(res.status, 401)
  }
  assert.equal((await call("settings")).status, 401)
  assert.equal(github.requests, 0)
  github.user = 42
  assert.equal((await login()).headers.get("location"), "/admin/?error=owner")
  assert.equal(db.prepare("SELECT count(*) AS n FROM sessions").get().n, 0)
})

test("삭제 미리보기는 초안을 만들지 않으며 공개 글과 비공개 초안 삭제는 별도로 확인한다", async t => {
  const { call, login, db, github } = setup(t)
  const cookie = (await login()).headers.getSetCookie().find(c => c.startsWith("__Host-devy_writer=")).split(";")[0]
  const target = { language: "en", slug: "my-post" }
  const preview = await (await call("delete-preview", cookie, target)).json()
  assert.deepEqual(preview, { ...target, title: "en 원문", sha: "f".repeat(40) })
  assert.deepEqual(await (await call("drafts", cookie)).json(), [])
  assert.equal((await call("delete-post", cookie, preview)).status, 400)
  assert.equal((await call("delete-post", cookie, { ...target, confirmation: "삭제" })).status, 400)
  assert.equal((await call("delete-post", cookie, { ...preview, confirmation: "삭제" }, "https://example.org")).status, 403)
  const saved = await (await call("edit", cookie, target)).json()
  const item = { id: saved.id, revision: saved.revision }
  assert.equal((await call("delete-draft", cookie, item)).status, 400)
  const confirmed = { ...item, confirmation: "삭제" }
  assert.equal((await call("delete-draft", cookie, { ...confirmed, revision: 9 })).status, 409)
  db.prepare("UPDATE drafts SET publishing_until=?").run(Date.now() + 60000)
  assert.equal((await call("delete-draft", cookie, confirmed)).status, 409)
  db.exec("UPDATE drafts SET publishing_until=0")
  assert.deepEqual(await (await call("delete-draft", cookie, confirmed)).json(), { deleted: true })
  assert.equal((await call("delete-draft", cookie, confirmed)).status, 409)
  assert.deepEqual(await (await call("delete-preview", cookie, target)).json(), preview)
  github.user = 1
  assert.equal((await call("delete-post", cookie, { ...preview, confirmation: "삭제" })).status, 403)
})

test("기존 글은 언어별로 한 번만 가져오고 서버가 작성일과 경로, 원본 버전을 보호한다", async t => {
  const { call, login, db } = setup(t)
  const result = await login("edit=en%2Fmy-post")
  assert.equal(result.headers.get("location"), "/admin/write/?edit=en/my-post")
  const cookie = result.headers.getSetCookie().find(c => c.startsWith("__Host-devy_writer=")).split(";")[0]
  const open = language => call("edit", cookie, { language, slug: "my-post" }).then(r => r.json())
  const [a, b] = await Promise.all([open("ko"), open("ko")])
  const en = await open("en")
  assert.equal(a.title, "ko 원문")
  assert.equal(a.source.seriesOrder, 3)
  assert.equal(a.id, b.id)
  assert.notEqual(en.id, a.id)
  assert.equal(en.title, "en 원문")
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM drafts").get().n, 2)
  assert.equal((await call("edit", cookie, { language: "fr", slug: "my-post" })).status, 400)
  assert.equal((await call("edit", cookie, { language: "ko", slug: "../my-post" })).status, 400)
  assert.equal((await call("save", cookie, { ...a, date: "2025-05-01" })).status, 409)
  assert.equal((await call("save", cookie, { ...a, slug: "other" })).status, 409)
  assert.equal((await call("save", cookie, { ...a, source: { sha: "fake", language: "en" }, markdown: "비공개 수정본" })).status, 200)
  const saved = await open("ko")
  assert.equal(saved.markdown, "비공개 수정본")
  assert.deepEqual(saved.source, a.source)
  assert.equal((await open("en")).markdown, "원문입니다.")
  assert.equal((await call("save", cookie, a)).status, 409)
  assert.equal((await call("save", cookie, { ...draft, source: a.source })).status, 200)
  assert.equal((await (await call("drafts", cookie)).json()).find(d => d.id === draft.id).source, undefined)
})

test("웹에서 이미 발행한 글은 원래 초안과 PR을 이어서 연다", async t => {
  const { call, login, db } = setup(t)
  const cookie = (await login()).headers.getSetCookie().find(c => c.startsWith("__Host-devy_writer=")).split(";")[0]
  const publication = { slug: draft.slug, sha: "a".repeat(40), merged: true }
  db.prepare("INSERT INTO drafts(id,revision,body,publication,updated) VALUES(?,1,?,?,1)")
    .run(draft.id, JSON.stringify({ ...draft, revision: 1 }), JSON.stringify(publication))
  const opened = await (await call("edit", cookie, { language: "ko", slug: draft.slug })).json()
  assert.equal(opened.id, draft.id)
  assert.deepEqual(opened.publication, publication)
})

test("인증된 본인만 저장하고 요청마다 소유권과 초안 버전을 확인한다", async t => {
  const { call, login, github } = setup(t)
  const result = await login()
  assert.equal(result.headers.get("location"), "/admin/write/")
  const session = result.headers.getSetCookie().find(c => c.startsWith("__Host-devy_writer="))
  assert.match(session, /Secure; SameSite=Lax; HttpOnly/)
  const cookie = session.split(";")[0]
  assert.deepEqual(await (await call("session", cookie)).json(), { authenticated: true })
  assert.equal((await call("save", cookie, draft, "https://other.example")).status, 403)
  const forged = { ...draft, publication: { slug: "existing", sha: "fake" } }
  assert.equal(await (await call("save", cookie, forged)).json(), 1)
  assert.equal((await call("save", cookie, draft)).status, 409)
  const first = { ...draft, revision: 1 }
  assert.deepEqual(await (await call("drafts", cookie)).json(), [first])
  assert.equal((await call("publish", cookie, { ...first, slug: "../demo" })).status, 400)
  assert.equal((await call("publish", cookie, { ...first, markdown: "다른 본문" })).status, 409)
  assert.equal((await call("save", cookie, first)).status, 200)
  github.user = 1
  assert.equal((await call("publish", cookie, { ...first, revision: 2 })).status, 403)
  assert.equal((await call("drafts", cookie)).status, 401)
})

test("로그아웃과 만료는 서버에서 세션을 무효화한다", async t => {
  const { call, login, db } = setup(t)
  const session = async () => (await login()).headers.getSetCookie().find(c => c.startsWith("__Host-devy_writer=")).split(";")[0]
  const first = await session()
  assert.equal((await call("logout", first, {})).status, 200)
  assert.equal((await call("drafts", first)).status, 401)
  const second = await session()
  db.exec("UPDATE sessions SET expires=0")
  assert.equal((await call("save", second, draft)).status, 401)
})

test("설정 API는 소유자를 재확인하고 외부 출처의 저장 요청을 거부한다", async t => {
  const { call, login, github } = setup(t)
  const cookie = (await login()).headers.getSetCookie().find(c => c.startsWith("__Host-devy_writer=")).split(";")[0]
  const snapshot = await (await call("settings", cookie)).json()
  assert.equal(snapshot.version, "a".repeat(40))
  assert.equal((await call("settings", cookie, snapshot, "https://example.org")).status, 403)
  github.user = 42
  assert.equal((await call("settings", cookie, snapshot)).status, 403)
  assert.equal((await call("settings", cookie)).status, 401)
})
