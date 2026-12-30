import type { WriterDraft } from "../src/types/writer.ts"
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

export function renderPost(d: WriterDraft, local = false, updated = today()) {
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
