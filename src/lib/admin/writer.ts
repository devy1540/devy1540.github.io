import type { LocalPost, WriterDraft } from "@/types/writer"
export type { WriterDraft } from "@/types/writer"

export const localWriter = import.meta.env.DEV && import.meta.env.MODE === "writer"
export const localPublications = new Map<string, string>()
export let writerSignedIn = false

async function request<T>(path: string, draft?: WriterDraft): Promise<T> {
  const response = await fetch(`/__writer/${path}`, {
    method: draft ? "POST" : "GET",
    headers: draft ? { "Content-Type": "application/json" } : {},
    body: draft ? JSON.stringify(draft) : undefined,
    cache: "no-store",
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error ?? "글쓰기 서버에 연결할 수 없습니다.")
  return data
}

export async function loadLocalPublications() {
  const posts = await request<LocalPost[]>("posts")
  writerSignedIn = true
  for (const post of posts) localPublications.set(post.slug, post.id)
  return posts
}

export const listDrafts = () => request<WriterDraft[]>("drafts")
export const saveDraft = (draft: WriterDraft) => request<number>("save", draft)
export const publishDraft = (draft: WriterDraft) => request<string>("publish", draft)
