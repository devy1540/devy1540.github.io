import { articleRef, assertOriginal, deletionTarget, draftDeletion, postDeletion, renderPost, slugPattern, validDraft, WriterError } from "../scripts/writer-data.ts"
import type { ArticleRef, Publication, WriterDraft } from "../src/types/writer.ts"
import { deletePost, ownerId, publishPost, publishSettings, readArticle, readSettings } from "./github.ts"

const origin = "https://dev.devy.dev"
const callback = origin + "/__writer/callback"
const clientId = "Iv23liiV42UHqBbievJd"
const sidCookie = "__Host-devy_writer"
const stateCookie = "__Host-devy_oauth"

interface Statement {
  bind(...values: (string | number)[]): Statement
  first<T>(): Promise<T | null>
  all<T>(): Promise<{ results: T[] }>
  run(): Promise<{ meta: { changes: number } }>
}
interface Env {
  DB: { prepare(sql: string): Statement }
  GITHUB_CLIENT_SECRET: string
}
interface Row { body: string; updated: number; publication: string | null }
type Session = { token: string; expires: number }

const cookie = (name: string, value: string, seconds: number, httpOnly = true) =>
  `${name}=${value}; Path=/; Max-Age=${seconds}; Secure; SameSite=Lax${httpOnly ? "; HttpOnly" : ""}`
function getCookie(request: Request, name: string) {
  return request.headers.get("Cookie")?.split(/;\s*/).find(v => v.startsWith(name + "="))?.slice(name.length + 1)
}
function reply(data: unknown, status = 200, cookies: string[] = []) {
  const res = Response.json(data, { status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } })
  for (const value of cookies) res.headers.append("Set-Cookie", value)
  return res
}
function redirect(to: string, cookies: string[]) {
  const headers = new Headers({ Location: to, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" })
  for (const value of cookies) headers.append("Set-Cookie", value)
  return new Response(null, { status: 303, headers })
}

async function hash(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))
  return btoa(String.fromCharCode(...new Uint8Array(digest))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")
}

async function requireOwner(token: string) {
  const response = await fetch("https://api.github.com/user", {
    headers: { Authorization: "Bearer " + token, "User-Agent": "devy-blog-writer", Accept: "application/vnd.github+json" },
    redirect: "error",
  })
  if (response.status === 401) throw new WriterError(401, "GitHub 로그인이 만료됐습니다.")
  if (!response.ok) throw new WriterError(502, "GitHub 계정을 확인할 수 없습니다.")
  const user = await response.json() as { id?: number }
  if (user.id !== ownerId) throw new WriterError(403, "블로그 소유자만 사용할 수 있습니다.")
}

const editDestination = /^(ko|en)\/[a-z0-9-]{1,100}$/

async function login(url: URL) {
  const state = crypto.randomUUID()
  const verifier = crypto.randomUUID() + crypto.randomUUID()
  const edit = url.searchParams.get("edit") ?? ""
  const destination = editDestination.test(edit) ? edit : url.searchParams.get("write") === "1" ? "write" : "list"
  const params = new URLSearchParams({
    client_id: clientId, redirect_uri: callback, state, code_challenge_method: "S256",
    code_challenge: await hash(verifier),
  })
  return redirect("https://github.com/login/oauth/authorize?" + params, [
    cookie(stateCookie, [state, verifier, destination].join("."), 600),
  ])
}

async function completeLogin(request: Request, url: URL, env: Env) {
  const [state, verifier, destination] = (getCookie(request, stateCookie) ?? "").split(".")
  const code = url.searchParams.get("code")
  const clear = cookie(stateCookie, "", 0)
  if (!state || !code || !verifier || url.searchParams.get("state") !== state) {
    return redirect("/admin/?error=login", [clear])
  }
  try {
    const response = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST", redirect: "error", headers: { Accept: "application/json" },
      body: new URLSearchParams({
        client_id: clientId, client_secret: env.GITHUB_CLIENT_SECRET,
        code, redirect_uri: callback, code_verifier: verifier,
      }),
    })
    const auth = await response.json() as { access_token?: string; expires_in?: number }
    if (!response.ok || !auth.access_token) throw new Error()
    await requireOwner(auth.access_token)
    const sid = crypto.randomUUID() + crypto.randomUUID()
    const ttl = Math.min(auth.expires_in ?? 28800, 28800)
    await env.DB.prepare("DELETE FROM sessions WHERE expires <= ?").bind(Date.now()).run()
    await env.DB.prepare("INSERT INTO sessions (sid, token, expires) VALUES (?, ?, ?)")
      .bind(await hash(sid), auth.access_token, Date.now() + ttl * 1000).run()
    const target = destination && editDestination.test(destination) ? "/admin/write/?edit=" + destination
      : destination === "write" ? "/admin/write/" : "/admin/"
    return redirect(target, [
      clear, cookie(sidCookie, sid, ttl), cookie("devy_signed_in", "1", ttl, false),
    ])
  } catch (error) {
    return redirect(error instanceof WriterError && error.status === 403 ? "/admin/?error=owner" : "/admin/?error=login", [clear])
  }
}

function withPublication(row: Row): WriterDraft {
  const draft = JSON.parse(row.body) as WriterDraft
  if (row.publication) draft.publication = JSON.parse(row.publication) as Publication
  return draft
}

function draftData(draft: WriterDraft) {
  const { id, title, date, description, slug, tags, markdown } = draft
  return { id, title, date, description, slug, tags, markdown }
}

async function openArticle(env: Env, token: string, { language, slug }: ArticleRef) {
  // 웹에서 처음 발행한 글은 별도 source가 없으며 기존 발행 기록이 원문을 식별한다.
  const match = `COALESCE(json_extract(body,'$.source.language'), 'ko') = ?
    AND COALESCE(json_extract(body,'$.source.slug'), json_extract(publication,'$.slug')) = ?`
  const find = () => env.DB.prepare(`SELECT body,updated,publication FROM drafts WHERE ${match}`)
    .bind(language, slug).first<Row>()
  const existing = await find()
  if (existing) return reply(withPublication(existing))
  const original = await readArticle(token, { language, slug })
  // 동시에 두 탭에서 열어도 먼저 만들어진 수정본 하나를 이어서 쓴다.
  await env.DB.prepare(`INSERT INTO drafts(id,revision,body,updated)
    SELECT ?,1,?,? WHERE NOT EXISTS (SELECT 1 FROM drafts WHERE ${match})`)
    .bind(original.id, JSON.stringify(original), Date.now(), language, slug).run()
  const row = await find()
  if (!row) throw new WriterError(409, "기존 글을 다시 열어 주세요.")
  return reply(withPublication(row))
}

async function save(env: Env, draft: WriterDraft) {
  const revision = draft.revision + 1
  const prior = draft.revision > 0 ? await env.DB.prepare("SELECT body,updated,publication FROM drafts WHERE id=? AND revision=?")
    .bind(draft.id, draft.revision).first<Row>() : null
  const original = prior && withPublication(prior)
  if (original) assertOriginal(draft, original)
  const body = JSON.stringify({ ...draftData(draft), revision, source: original?.source })
  const now = Date.now()
  const query = draft.revision === 0
    ? env.DB.prepare("INSERT OR IGNORE INTO drafts(id, revision, body, updated) VALUES (?, ?, ?, ?)").bind(draft.id, revision, body, now)
    : env.DB.prepare("UPDATE drafts SET revision=?,body=?,updated=? WHERE id=? AND revision=? AND publishing_until <= ?")
      .bind(revision, body, now, draft.id, draft.revision, now)
  if (!(await query.run()).meta.changes) throw new WriterError(409, "발행 중이거나 다른 탭에서 수정한 글입니다. 사본으로 저장해 주세요.")
  return reply(revision)
}

async function publish(env: Env, draft: WriterDraft, token: string) {
  if (!draft.title.trim() || !draft.markdown.trim() || !slugPattern.test(draft.slug)) {
    throw new WriterError(400, "제목, 본문, 글 주소를 확인해 주세요.")
  }
  const now = Date.now()
  const until = now + 120000
  const row = await env.DB.prepare(
    "UPDATE drafts SET publishing_until=? WHERE id=? AND revision=? AND publishing_until <= ? RETURNING body,updated,publication"
  ).bind(until, draft.id, draft.revision, now).first<Row>()
  if (!row) throw new WriterError(409, "초안이 변경되었거나 이미 발행 중입니다.")
  try {
    const saved = withPublication(row)
    if (JSON.stringify(draftData(saved)) !== JSON.stringify(draftData(draft))) {
      throw new WriterError(409, "저장된 초안과 내용이 다릅니다. 다시 저장해 주세요.")
    }
    // 브라우저가 지정한 이전 PR이나 파일 SHA는 신뢰하지 않는다.
    const result = await publishPost(token, saved, renderPost(saved, false, new Date(row.updated).toISOString().slice(0, 10)))
    const change = await env.DB.prepare("UPDATE drafts SET publication=?, publishing_until=0 WHERE id=? AND publishing_until=?")
      .bind(JSON.stringify(result), saved.id, until).run()
    if (!change.meta.changes) throw new WriterError(409, "GitHub에서 발행 결과를 확인해 주세요.")
    return reply(result)
  } catch (error) {
    await env.DB.prepare("UPDATE drafts SET publishing_until=0 WHERE id=? AND publishing_until=?").bind(draft.id, until).run()
    throw error
  }
}

async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  if (url.origin !== origin || !url.pathname.startsWith("/__writer/")) return reply({}, 404)
  const route = url.pathname.slice("/__writer/".length)
  const get = request.method === "GET"
  if (get && route === "login") return login(url)
  if (get && route === "callback") return completeLogin(request, url, env)
  if (!get && (request.method !== "POST" || request.headers.get("Origin") !== origin ||
    request.headers.get("Content-Type") !== "application/json")) return reply({ error: "허용되지 않은 요청입니다." }, 403)

  const sid = await hash(getCookie(request, sidCookie) || "")
  const clear = [cookie(sidCookie, "", 0), cookie("devy_signed_in", "", 0, false)]
  if (!get && route === "logout") {
    await env.DB.prepare("DELETE FROM sessions WHERE sid=?").bind(sid).run()
    return reply({}, 200, clear)
  }
  const session = await env.DB.prepare("SELECT token,expires FROM sessions WHERE sid=? AND expires > ?")
    .bind(sid, Date.now()).first<Session>()
  if (!session) return get && route === "session" ? reply({ authenticated: false }, 200, clear) : reply({ error: "로그인이 필요합니다." }, 401)
  try {
    await requireOwner(session.token)
  } catch (error) {
    if (!(error instanceof WriterError) || error.status === 502) throw error
    await env.DB.prepare("DELETE FROM sessions WHERE sid=?").bind(sid).run()
    return get && route === "session" ? reply({ authenticated: false }, 200, clear) : reply({ error: error.message }, error.status, clear)
  }
  if (get && route === "session") return reply({ authenticated: true })
  if (get && route === "drafts") {
    const rows = await env.DB.prepare("SELECT body,updated,publication FROM drafts ORDER BY updated DESC").all<Row>()
    return reply(rows.results.map(withPublication))
  }
  if (get && route === "settings") return reply(await readSettings(session.token))
  if (!get && ["settings", "save", "publish", "edit", "delete-preview", "delete-post", "delete-draft"].includes(route)) {
    const body = await request.text()
    if (new TextEncoder().encode(body).length > 1_000_000) throw new WriterError(413, "초안은 UTF-8 기준 1MB 이내로 저장해 주세요.")
    const draft: unknown = JSON.parse(body)
    if (route === "settings") return reply(await publishSettings(session.token, draft))
    if (route === "delete-preview") {
      return reply(deletionTarget(await readArticle(session.token, articleRef(draft))))
    }
    if (route === "delete-post") return reply(await deletePost(session.token, postDeletion(draft)))
    if (route === "delete-draft") {
      const { id, revision } = draftDeletion(draft)
      const change = await env.DB.prepare("DELETE FROM drafts WHERE id=? AND revision=? AND publishing_until <= ?")
        .bind(id, revision, Date.now()).run()
      if (!change.meta.changes) throw new WriterError(409, "초안이 변경되었거나 발행 중입니다. 목록을 새로고침해 주세요.")
      return reply({ deleted: true })
    }
    if (route === "edit") return openArticle(env, session.token, articleRef(draft))
    if (!validDraft(draft)) throw new WriterError(400, "글의 형식이나 길이를 확인해 주세요.")
    return route === "save" ? save(env, draft) : publish(env, draft, session.token)
  }
  return reply({}, 404)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await handle(request, env)
    } catch (error) {
      if (error instanceof WriterError) return reply({ error: error.message }, error.status)
      if (error instanceof SyntaxError) return reply({ error: "올바른 요청이 아닙니다." }, 400)
      return reply({ error: "처리하지 못했습니다. 저장 상태와 GitHub 발행 내역을 확인해 주세요." }, 502)
    }
  },
}
