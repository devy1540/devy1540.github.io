import type { LocalPost, Publication, WriterDraft } from "@/types/writer"
export type { WriterDraft } from "@/types/writer"

export const localWriter = import.meta.env.DEV && import.meta.env.MODE === "writer"
export const githubCliWriter = import.meta.env.DEV && import.meta.env.MODE === "github"
export const localPublications = new Map<string, string>()
export let writerSignedIn = false

export class WriterRequestError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export async function writerRequest<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(`/__writer/${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    credentials: "same-origin",
    redirect: "error",
  })
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new WriterRequestError(response.status, "글쓰기 서버에 연결할 수 없습니다.")
  }
  const data = await response.json()
  if (!response.ok) throw new WriterRequestError(response.status, data.error ?? "글쓰기 서버에 연결할 수 없습니다.")
  return data
}

export async function loadLocalPublications() {
  const posts = await writerRequest<LocalPost[]>("posts")
  writerSignedIn = true
  for (const post of posts) localPublications.set(post.slug, post.id)
  return posts
}

export const listDrafts = () => writerRequest<WriterDraft[]>("drafts")
export const saveDraft = (draft: WriterDraft) => writerRequest<number>("save", draft)
export const publishDraft = (draft: WriterDraft) => writerRequest<string | Publication>("publish", draft)
