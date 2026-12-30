import { randomUUID } from "node:crypto"
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import type { IncomingMessage } from "node:http"
import { homedir } from "node:os"
import { join, resolve, sep } from "node:path"
import { isDeepStrictEqual } from "node:util"
import type { Plugin } from "vite"
import type { LocalPost, WriterDraft } from "../src/types/writer"
import { assertValidPostDates } from "../src/lib/post-dates.ts"

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const today = () => new Date().toISOString().slice(0, 10)

class WriterError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

function validDraft(value: unknown): value is WriterDraft {
  if (!value || typeof value !== "object") return false
  const d = value as Record<string, unknown>
  const line = (v: unknown, length: number) =>
    typeof v === "string" && v.length <= length && !/[\r\n\0]/.test(v)
  if (!(typeof d.id === "string" && uuid.test(d.id)
    && typeof d.revision === "number" && Number.isSafeInteger(d.revision) && d.revision >= 0
    && line(d.title, 200) && line(d.slug, 100)
    && typeof d.description === "string" && d.description.length <= 500
    && typeof d.markdown === "string" && d.markdown.length <= 1_000_000
    && Array.isArray(d.tags) && d.tags.length <= 30 && d.tags.every(t => line(t, 40))
    && new Set(d.tags).size === d.tags.length && typeof d.date === "string")) return false
  try {
    assertValidPostDates({ date: d.date, updated: today() })
    return true
  } catch { return false }
}

async function readDraft(req: IncomingMessage) {
  let text = ""
  req.setEncoding("utf8")
  for await (const chunk of req) {
    text += chunk
    if (text.length > 2_100_000) throw new WriterError(413, "글이 너무 큽니다.")
  }
  const draft: unknown = JSON.parse(text)
  if (!validDraft(draft)) throw new WriterError(400, "글의 형식이나 길이를 확인해 주세요.")
  return draft
}

function renderPost(d: WriterDraft) {
  return [
    "---",
    `title: ${JSON.stringify(d.title.trim())}`,
    `date: "${d.date}"`,
    `updated: "${today()}"`,
    `description: ${JSON.stringify(d.description.replace(/[\r\n]+/g, " ").trim())}`,
    `tags: ${JSON.stringify(d.tags)}`,
    `localDraft: "${d.id}"`,
    "---", "", d.markdown, "",
  ].join("\n")
}

function replaceFile(path: string, text: string) {
  const tmp = path + "." + randomUUID()
  writeFileSync(tmp, text, { flag: "wx", mode: 0o600 })
  renameSync(tmp, path)
}

function openStore(root: string) {
  const dir = resolve(process.env.DEVY_WRITER_DIR || join(homedir(), ".local/share/devy-writer"))
  if (dir === root || dir.startsWith(root + sep)) throw new Error("초안 폴더는 저장소 밖에 두세요.")
  const drafts = join(dir, "drafts")
  const posts = join(dir, "posts")
  for (const folder of [drafts, posts]) mkdirSync(folder, { recursive: true, mode: 0o700 })

  function read(id: string): WriterDraft {
    const value: unknown = JSON.parse(readFileSync(join(drafts, id + ".json"), "utf8"))
    if (!validDraft(value) || id !== value.id) throw new WriterError(500, "저장된 초안을 읽지 못했습니다.")
    return value
  }
  function published(): LocalPost[] {
    return readdirSync(posts).filter(name => name.endsWith(".md")).map(name => {
      const raw = readFileSync(join(posts, name), "utf8")
      const id = raw.match(/^localDraft: "([a-f0-9-]+)"$/m)?.[1]
      const slug = name.slice(0, -3)
      if (!id || !uuid.test(id) || !slugPattern.test(slug)) throw new WriterError(500, "로컬 발행 파일을 확인해 주세요.")
      return { id, slug, raw }
    })
  }
  return {
    dir,
    published,
    list: () => readdirSync(drafts).filter(name => name.endsWith(".json") && uuid.test(name.slice(0, -5))).map(name => read(name.slice(0, -5))),
    write(d: WriterDraft, publish: boolean) {
      const path = join(drafts, d.id + ".json")
      const current = existsSync(path) ? read(d.id) : null
      if ((current?.revision ?? 0) !== d.revision) throw new WriterError(409, "다른 탭에서 수정한 글입니다. 사본으로 저장해 주세요.")
      if (!publish) {
        const revision = d.revision + 1
        replaceFile(path, JSON.stringify({ ...d, revision }))
        return revision
      }
      if (!current || !isDeepStrictEqual(current, d)) throw new WriterError(409, "발행 전에 초안을 저장해 주세요.")
      if (!slugPattern.test(d.slug) || !d.title.trim() || !d.markdown.trim()) throw new WriterError(400, "제목, 본문, 글 주소를 확인해 주세요.")
      const slug = d.slug
      const local = published()
      if (existsSync(join(root, "content/posts/ko", slug + ".md")) || local.some(p => p.slug === slug && p.id !== d.id)) {
        throw new WriterError(409, "이미 사용 중인 글 주소입니다.")
      }
      if (local.some(p => p.id === d.id && p.slug !== slug)) throw new WriterError(409, "이미 발행한 글의 주소는 변경할 수 없습니다.")
      replaceFile(join(posts, slug + ".md"), renderPost(d))
      return `/posts/${slug}/`
    },
  }
}

export function localWriterPlugin(): Plugin {
  return {
    name: "local-writer",
    apply: (_, env) => env.command === "serve" && env.mode === "writer" && !env.isPreview,
    transformIndexHtml(html) {
      return html.replace(/<script async src="https:\/\/pagead2[^>]+><\/script>/, "")
    },
    configureServer(server) {
      const { host, port, strictPort } = server.config.server
      if (host !== "127.0.0.1" || !port || !strictPort) throw new Error("pnpm dev:writer 로 실행하세요.")
      const store = openStore(server.config.root)
      const origin = `http://127.0.0.1:${port}`
      const cookie = `devy_writer_${port}=${randomUUID()}`
      let key = process.env.DEVY_WRITER_KEY || randomUUID()
      function showLogin() {
        const file = join(store.dir, "login.txt")
        replaceFile(file, `${origin}/__writer/login/${key}\n`)
        server.config.logger.info(`글쓰기용 일회용 주소를 저장했습니다. ${file}`)
      }
      server.httpServer?.once("listening", showLogin)
      server.middlewares.use("/__writer", async (req, res) => {
        res.setHeader("Cache-Control", "no-store")
        res.setHeader("Referrer-Policy", "no-referrer")
        res.setHeader("Content-Type", "application/json; charset=utf-8")
        try {
          if (req.socket.remoteAddress !== "127.0.0.1" || "http://" + req.headers.host !== origin
            || (req.headers.origin && req.headers.origin !== origin)) throw new WriterError(403, "로컬 요청만 허용됩니다.")
          if (req.method === "GET" && req.url === "/login/" + key) {
            key = randomUUID()
            showLogin()
            res.writeHead(303, { Location: "/admin/write/", "Set-Cookie": cookie + "; HttpOnly; SameSite=Strict; Path=/__writer/" })
            res.end()
            return
          }
          if (!req.headers.cookie?.split(/;\s*/).includes(cookie)) throw new WriterError(401, "글쓰기 전용 주소로 접속해 주세요.")
          if (req.method === "GET" && req.url === "/drafts") res.end(JSON.stringify(store.list()))
          else if (req.method === "GET" && req.url === "/posts") res.end(JSON.stringify(store.published()))
          else if (req.method === "POST" && (req.url === "/save" || req.url === "/publish")) {
            if (req.headers.origin !== origin || req.headers["content-type"] !== "application/json") throw new WriterError(403, "잘못된 요청입니다.")
            const draft = await readDraft(req)
            res.end(JSON.stringify(store.write(draft, req.url === "/publish")))
          } else throw new WriterError(404, "요청한 경로가 없습니다.")
        } catch (error) {
          res.statusCode = error instanceof WriterError ? error.status : error instanceof SyntaxError ? 400 : 500
          res.end(JSON.stringify({ error: error instanceof WriterError ? error.message : "글쓰기 파일을 확인해 주세요." }))
        }
      })
    },
  }
}
