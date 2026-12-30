import { createHash, randomUUID } from "node:crypto"
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs"
import type { IncomingMessage } from "node:http"
import { homedir } from "node:os"
import { join, resolve, sep } from "node:path"
import { isDeepStrictEqual } from "node:util"
import type { Plugin } from "vite"
import type { ArticleRef, LocalPost, WriterDraft } from "../src/types/writer"
import { articleRef, assertOriginal, deletionTarget, draftDeletion, importArticle, postDeletion, uuid, slugPattern, WriterError, validDraft, renderPost } from "./writer-data.ts"
import { checkCliOwner, githubCli } from "./github-cli.ts"
import { deletePost, publishPost, publishSettings, readArticle, readSettings } from "../worker/github.ts"
import { parseSettings, prepareSettings, settingsPath } from "./settings-data.ts"
import type { SettingsSnapshot } from "../src/lib/site-settings.ts"

async function readBody(req: IncomingMessage): Promise<unknown> {
  let text = ""
  req.setEncoding("utf8")
  for await (const chunk of req) {
    text += chunk
    if (text.length > 2_100_000) throw new WriterError(413, "글이 너무 큽니다.")
  }
  return JSON.parse(text)
}

function replaceFile(path: string, text: string) {
  const tmp = path + "." + randomUUID()
  writeFileSync(tmp, text, { flag: "wx", mode: 0o600 })
  renameSync(tmp, path)
}

function openStore(root: string, github: boolean) {
  const folder = github ? "devy-github-writer" : "devy-writer"
  const dir = resolve(process.env.DEVY_WRITER_DIR || join(homedir(), ".local/share", folder))
  const publishing = new Set<string>()
  if (dir === root || dir.startsWith(root + sep)) throw new Error("초안 폴더는 저장소 밖에 두세요.")
  const drafts = join(dir, "drafts")
  const posts = join(dir, "posts")
  const hidden = join(dir, "hidden")
  const marker = (ref: ArticleRef) => join(hidden, ref.language + "." + ref.slug)
  for (const folder of [drafts, posts, hidden]) mkdirSync(folder, { recursive: true, mode: 0o700 })

  function read(id: string): WriterDraft {
    const value: unknown = JSON.parse(readFileSync(join(drafts, id + ".json"), "utf8"))
    if (!validDraft(value) || id !== value.id) throw new WriterError(500, "저장된 초안을 읽지 못했습니다.")
    return value
  }
  function published(): LocalPost[] {
    return readdirSync(posts).filter(name => name.endsWith(".md")).map(name => {
      const raw = readFileSync(join(posts, name), "utf8")
      const id = raw.match(/^localDraft: "([a-f0-9-]+)"$/m)?.[1]
      const language = name.startsWith("en.") ? "en" : "ko"
      const slug = name.slice(language === "en" ? 3 : 0, -3)
      if (!id || !uuid.test(id) || !slugPattern.test(slug)) throw new WriterError(500, "로컬 발행 파일을 확인해 주세요.")
      return { id, slug, raw, language }
    })
  }
  const list = () => readdirSync(drafts).filter(name => name.endsWith(".json") && uuid.test(name.slice(0, -5))).map(name => read(name.slice(0, -5)))
  function readLocal({ language, slug }: ArticleRef, overlay = false) {
    const local = join(posts, (language === "en" ? "en." : "") + slug + ".md")
    const path = overlay && existsSync(local) ? local : join(root, "content/posts", language, slug + ".md")
    if (overlay && existsSync(marker({ language, slug }))) throw new WriterError(404, "이미 삭제한 글입니다.")
    if (!existsSync(path)) throw new WriterError(404, "원문 파일을 찾지 못했습니다.")
    const raw = readFileSync(path, "utf8")
    return importArticle({ language, slug }, raw, createHash("sha256").update(raw).digest("hex"))
  }
  const settingsFile = join(dir, "settings.json")
  function localSettings(): SettingsSnapshot {
    if (existsSync(settingsFile)) return JSON.parse(readFileSync(settingsFile, "utf8"))
    const raw = readFileSync(join(root, settingsPath), "utf8")
    return { version: createHash("sha256").update(raw).digest("hex"), settings: parseSettings(raw) }
  }
  return {
    dir,
    settings: () => github ? readSettings(githubCli) : localSettings(),
    async saveSettings(input: unknown) {
      if (github) return publishSettings(githubCli, input)
      const current = localSettings()
      const next = await prepareSettings(input, current)
      if (localSettings().version !== current.version) throw new WriterError(409, "다른 탭에서 설정이 변경됐습니다.")
      replaceFile(settingsFile, JSON.stringify(next))
      return next
    },
    published: () => [...published(), ...readdirSync(hidden).filter(name => /^(ko|en)\.[a-z0-9-]+$/.test(name))
      .map(name => ({ deleted: true, language: name.slice(0, 2), slug: name.slice(3) }))],
    list,
    async previewDelete(ref: ArticleRef) {
      return deletionTarget(github ? await readArticle(githubCli, ref) : readLocal(ref, true))
    },
    async deletePost(input: unknown) {
      const target = postDeletion(input)
      if (github) return deletePost(githubCli, target)
      const current = deletionTarget(readLocal(target, true))
      if (target.sha !== current.sha) throw new WriterError(409, "원문이 변경됐습니다. 다시 확인해 주세요.")
      // 테스트 서버는 저장소 파일을 건드리지 않고 로컬 목록에서만 숨긴다.
      replaceFile(marker(target), "")
      return { deleted: true }
    },
    deleteDraft(input: unknown) {
      const { id, revision } = draftDeletion(input)
      const path = join(drafts, id + ".json")
      if (publishing.has(id) || !existsSync(path) || read(id).revision !== revision) {
        throw new WriterError(409, "초안이 변경되었거나 발행 중입니다. 목록을 새로고침해 주세요.")
      }
      if (!github && published().some(post => post.id === id && !existsSync(marker(post)))) {
        throw new WriterError(409, "로컬 발행본을 먼저 삭제해 주세요.")
      }
      unlinkSync(path)
      return { deleted: true }
    },
    async edit(ref: ArticleRef) {
      const find = () => list().find(d => (d.source?.language ?? "ko") === ref.language &&
        (d.source?.slug ?? d.publication?.slug) === ref.slug)
      const prior = find()
      if (prior) return prior
      const draft = github ? await readArticle(githubCli, ref) : readLocal(ref)
      const concurrent = find()
      if (concurrent) return concurrent
      replaceFile(join(drafts, draft.id + ".json"), JSON.stringify(draft))
      return draft
    },
    async write(d: WriterDraft, publish: boolean) {
      if (publishing.has(d.id)) throw new WriterError(409, "이미 발행 중인 글입니다.")
      const path = join(drafts, d.id + ".json")
      const current = existsSync(path) ? read(d.id) : null
      delete d.publication
      delete d.source
      if (current) assertOriginal(d, current)
      if (current?.source) d.source = current.source
      if (current?.publication) d.publication = current.publication
      if ((current?.revision ?? 0) !== d.revision) throw new WriterError(409, "다른 탭에서 수정한 글입니다. 사본으로 저장해 주세요.")
      if (!publish) {
        const revision = d.revision + 1
        replaceFile(path, JSON.stringify({ ...d, revision }))
        return revision
      }
      if (!current || !isDeepStrictEqual(current, d)) throw new WriterError(409, "발행 전에 초안을 저장해 주세요.")
      if (!slugPattern.test(d.slug) || !d.title.trim() || !d.markdown.trim()) throw new WriterError(400, "제목, 본문, 글 주소를 확인해 주세요.")
      if (github) {
        publishing.add(d.id)
        try {
          const updated = statSync(path).mtime.toISOString().slice(0, 10)
          const result = await publishPost(githubCli, current, renderPost(current, false, updated))
          replaceFile(path, JSON.stringify({ ...current, publication: result }))
          return result
        } finally {
          publishing.delete(d.id)
        }
      }
      const slug = d.slug
      const language = d.source?.language ?? "ko"
      if (d.source && readLocal(d.source).source?.sha !== d.source.sha) throw new WriterError(409, "원문이 변경되어 발행하지 않았습니다.")
      const local = published()
      if ((!d.source && existsSync(join(root, "content/posts/ko", slug + ".md"))) ||
        local.some(p => p.language === language && p.slug === slug && p.id !== d.id)) {
        throw new WriterError(409, "이미 사용 중인 글 주소입니다.")
      }
      if (local.some(p => p.id === d.id && p.slug !== slug)) throw new WriterError(409, "이미 발행한 글의 주소는 변경할 수 없습니다.")
      const prefix = language === "en" ? "en." : ""
      replaceFile(join(posts, prefix + slug + ".md"), renderPost(d, true))
      const hiddenPath = marker({ language, slug })
      if (existsSync(hiddenPath)) unlinkSync(hiddenPath)
      return `${language === "en" ? "/en" : ""}/posts/${slug}/`
    },
  }
}

export function localWriterPlugin(): Plugin {
  return {
    name: "local-writer",
    apply: (_, env) => env.command === "serve" && ["writer", "github"].includes(env.mode) && !env.isPreview,
    transformIndexHtml(html) {
      return html.replace(/<script async src="https:\/\/pagead2[^>]+><\/script>/, "")
    },
    configureServer(server) {
      const { host, port, strictPort } = server.config.server
      if (host !== "127.0.0.1" || !port || !strictPort) throw new Error("pnpm dev:writer 로 실행하세요.")
      const github = server.config.mode === "github"
      const store = openStore(server.config.root, github)
      const origin = `http://127.0.0.1:${port}`
      let cookie = `devy_writer_${port}=${randomUUID()}`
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
            if (github) await checkCliOwner()
            res.writeHead(303, { Location: "/admin/write/", "Set-Cookie": cookie + "; HttpOnly; SameSite=Strict; Path=/__writer/" })
            res.end()
            return
          }
          const signedIn = req.headers.cookie?.split(/;\s*/).includes(cookie)
          if (github && req.method === "GET" && req.url === "/session") {
            if (signedIn) await checkCliOwner()
            res.end(JSON.stringify({ authenticated: !!signedIn }))
            return
          }
          if (!signedIn) throw new WriterError(401, "글쓰기 전용 주소로 접속해 주세요.")
          if (github && req.method === "POST" && req.url === "/logout" && req.headers.origin === origin) {
            cookie = `devy_writer_${port}=${randomUUID()}`
            res.end("{}")
            return
          }
          if (github) await checkCliOwner()
          if (req.method === "GET" && req.url === "/settings") return void res.end(JSON.stringify(await store.settings()))
          if (req.method === "GET" && req.url === "/drafts") res.end(JSON.stringify(store.list()))
          else if (req.method === "GET" && req.url === "/posts") res.end(JSON.stringify(store.published()))
          else if (req.method === "POST") {
            if (req.headers.origin !== origin || req.headers["content-type"] !== "application/json") throw new WriterError(403, "잘못된 요청입니다.")
            const draft = await readBody(req)
            if (req.url === "/settings") return void res.end(JSON.stringify(await store.saveSettings(draft)))
            if (req.url === "/delete-preview") return void res.end(JSON.stringify(await store.previewDelete(articleRef(draft))))
            if (req.url === "/delete-post") return void res.end(JSON.stringify(await store.deletePost(draft)))
            if (req.url === "/delete-draft") return void res.end(JSON.stringify(store.deleteDraft(draft)))
            if (req.url === "/edit") return void res.end(JSON.stringify(await store.edit(articleRef(draft))))
            if (req.url !== "/save" && req.url !== "/publish") throw new WriterError(404, "요청한 경로가 없습니다.")
            if (!validDraft(draft)) throw new WriterError(400, "글의 형식이나 길이를 확인해 주세요.")
            res.end(JSON.stringify(await store.write(draft, req.url === "/publish")))
          } else throw new WriterError(404, "요청한 경로가 없습니다.")
        } catch (error) {
          res.statusCode = error instanceof WriterError ? error.status : error instanceof SyntaxError ? 400 : 500
          res.end(JSON.stringify({ error: error instanceof WriterError ? error.message : "글쓰기 파일을 확인해 주세요." }))
        }
      })
    },
  }
}
