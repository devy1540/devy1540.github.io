import type { ArticleRef, DeleteTarget, WriterDraft } from "../src/types/writer.ts"
import { parseFrontmatter } from "../src/lib/post-frontmatter.ts"
import { assertValidPostDates } from "../src/lib/post-dates.ts"

export const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const today = () => new Date().toISOString().slice(0, 10)

export class WriterError extends Error {
  readonly status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}

export function validDraft(value: unknown): value is WriterDraft {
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

export function articleRef(value: unknown): ArticleRef {
  const { language, slug } = (value ?? {}) as Partial<ArticleRef>
  if ((language !== "ko" && language !== "en") || typeof slug !== "string" || slug.length > 100 || !slugPattern.test(slug)) {
    throw new WriterError(400, "글 주소와 언어를 확인해 주세요.")
  }
  return { language, slug }
}

export function draftDeletion(value: unknown) {
  const { id, revision, confirmation } = (value ?? {}) as Record<string, unknown>
  if (confirmation !== "삭제" || typeof id !== "string" || !uuid.test(id) ||
      typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 1) {
    throw new WriterError(400, "삭제할 초안과 확인 문구를 확인해 주세요.")
  }
  return { id, revision }
}

export function postDeletion(value: unknown) {
  const ref = articleRef(value)
  const { sha, confirmation } = value as Record<string, unknown>
  if (confirmation !== "삭제" || typeof sha !== "string" || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(sha)) {
    throw new WriterError(400, "삭제할 원문과 확인 문구를 확인해 주세요.")
  }
  return { ...ref, sha }
}

export function deletionTarget(draft: WriterDraft): DeleteTarget {
  if (!draft.source) throw new WriterError(409, "공개된 원문을 확인할 수 없습니다.")
  const { language, slug, sha } = draft.source
  return { language, slug, sha, title: draft.title }
}

export function importArticle(ref: ArticleRef, raw: string, sha: string): WriterDraft {
  const { data } = parseFrontmatter(raw)
  const header = raw.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n(?:\r?\n)?/)?.[0]
  if (!header || data.draft === "true" || (data.publishDate && String(data.publishDate) > today())) {
    throw new WriterError(409, "공개된 글만 수정할 수 있습니다.")
  }
  const content = raw.slice(header.length)
  const ending = content.match(/\r?\n$/)?.[0] ?? ""
  const { title, date, description = "", tags = [], series, seriesOrder } = data
  const draft = {
    id: crypto.randomUUID(), revision: 1, slug: ref.slug, title, date, description, tags,
    markdown: content.slice(0, content.length - ending.length),
    source: { ...ref, sha, header, ending, series, seriesOrder: seriesOrder ? Number(seriesOrder) : undefined },
  }
  if (!validDraft(draft) || !draft.markdown.trim()) throw new WriterError(422, "원문 형식을 확인해 주세요.")
  return draft
}

export function assertOriginal(draft: WriterDraft, original: WriterDraft) {
  if (original.source && (draft.slug !== original.source.slug || original.date !== draft.date)) {
    throw new WriterError(409, "기존 글의 주소와 최초 작성일은 변경할 수 없습니다.")
  }
}

function renderRevision(d: WriterDraft, local: boolean, updated: string) {
  const { header, ending } = d.source!
  const { data } = parseFrontmatter(header)
  const eol = header.includes("\r\n") ? "\r\n" : "\n"
  const changes = new Map<string, string>()
  if (data.title !== d.title) changes.set("title", JSON.stringify(d.title.trim()))
  if (data.description !== d.description) changes.set("description", JSON.stringify(d.description.replace(/[\r\n]+/g, " ").trim()))
  if (JSON.stringify(data.tags) !== JSON.stringify(d.tags)) changes.set("tags", JSON.stringify(d.tags))
  if (data.updated !== updated) changes.set("updated", JSON.stringify(updated))
  if (local) changes.set("localDraft", JSON.stringify(d.id))
  // 기존 필드 순서, 시리즈, 공개일, 알 수 없는 메타데이터를 그대로 둔다.
  const lines = header.split(eol)
  const end = lines.indexOf("---", 1)
  for (const [key, value] of changes) {
    const i = lines.findIndex(line => line.startsWith(key + ":"))
    if (i === -1) lines.splice(end, 0, key + ": " + value)
    else lines[i] = key + ": " + value
  }
  return lines.join(eol) + d.markdown.replace(/\r?\n/g, eol) + ending
}

export function renderPost(d: WriterDraft, local = false, updated = today()) {
  if (d.source) return renderRevision(d, local, updated)
  return [
    "---",
    `title: ${JSON.stringify(d.title.trim())}`,
    `date: "${d.date}"`,
    `updated: "${updated}"`,
    `description: ${JSON.stringify(d.description.replace(/[\r\n]+/g, " ").trim())}`,
    `tags: ${JSON.stringify(d.tags)}`,
    ...(local ? [`localDraft: "${d.id}"`] : []),
    "---", "", d.markdown, "",
  ].join("\n")
}
