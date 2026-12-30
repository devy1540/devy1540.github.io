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
  async function login() {
    const start = await call("login?write=1")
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
  for (const route of ["drafts", "save", "publish"]) {
    const res = await call(route, "devy_signed_in=1", route === "drafts" ? undefined : draft)
    assert.equal(res.status, 401)
  }
  assert.equal(github.requests, 0)
  github.user = 42
  assert.equal((await login()).headers.get("location"), "/admin/?error=owner")
  assert.equal(db.prepare("SELECT count(*) AS n FROM sessions").get().n, 0)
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
