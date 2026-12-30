import { imageFile, parseSettings, prepareSettings, serializeSettings, settingsPath } from "../scripts/settings-data.ts"
import type { SettingsSnapshot } from "../src/lib/site-settings.ts"
import { articleRef, importArticle, slugPattern, WriterError } from "../scripts/writer-data.ts"
import type { ArticleRef, Publication, WriterDraft } from "../src/types/writer.ts"

export const repository = "devy1540/devy1540.github.io"
export const ownerId = 50270201
const pullPrefix = `https://github.com/${repository}/pull/`
const encoder = new TextEncoder()

interface Pull {
  number: number
  node_id: string
  state: "open" | "closed"
  merged_at: string | null
  auto_merge: { merge_method: string } | null
  head: { sha: string; ref: string; repo: { full_name: string } | null }
  base: { ref: string }
}

interface Change {
  filename: string
  sha: string
  status: string
}

async function digest(algorithm: string, text: string) {
  const bytes = await crypto.subtle.digest(algorithm, encoder.encode(text))
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("")
}

function client(token: string) {
  return async function github<T>(path: string, body?: object, nullableStatus?: number): Promise<T> {
    const url = path === "/graphql" ? path : `/repos/${repository}${path}`
    const response = await fetch("https://api.github.com" + url, {
      method: body ? "POST" : "GET",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "devy-blog-writer",
      },
      body: body && JSON.stringify(body),
    }).catch(() => { throw new WriterError(502, "GitHub에 연결하지 못했습니다. 다시 시도해 주세요.") })
    if (response.status === nullableStatus) return null as T
    if (!response.ok) {
      throw new WriterError(502, `GitHub 요청에 실패했습니다 (${response.status}). 권한과 발행 상태를 확인해 주세요.`)
    }
    return response.json().catch(() => { throw new WriterError(502, "GitHub 응답을 읽지 못했습니다.") }) as Promise<T>
  }
}

type GitHubAccess = string | ReturnType<typeof client>

function postPath(ref: ArticleRef) {
  const { language, slug } = articleRef(ref)
  return `content/posts/${language}/${slug}.md`
}

export async function readArticle(token: GitHubAccess, ref: ArticleRef, version = "main") {
  const api = typeof token === "string" ? client(token) : token
  const path = postPath(ref)
  const file = await api<{ type: string; path: string; sha: string; encoding: string; content: string } | null>(
    `/contents/${path}?ref=${encodeURIComponent(version)}`, undefined, 404,
  )
  if (!file) throw new WriterError(404, "GitHub에서 글을 찾지 못했습니다.")
  if (file.path !== path || file.type !== "file" || !/^[a-f0-9]{40}$/.test(file.sha) || file.encoding !== "base64") {
    throw new WriterError(409, "GitHub의 글 파일 형식이나 크기를 확인해 주세요.")
  }
  const bytes = Uint8Array.from(atob(file.content), char => char.charCodeAt(0))
  return importArticle(ref, new TextDecoder("utf-8", { fatal: true }).decode(bytes), file.sha)
}

const enableAutoMerge = `mutation EnableAutoMerge($input: EnablePullRequestAutoMergeInput!) {
  enablePullRequestAutoMerge(input: $input) { pullRequest { merged autoMergeRequest { enabledAt } } }
}`

interface MergeResult {
  data?: { enablePullRequestAutoMerge?: { pullRequest: { merged: boolean; autoMergeRequest: unknown } } }
}

type GitHubApi = ReturnType<typeof client>
type MainCommit = { sha: string; commit: { tree: { sha: string } } }

function validatePull(pr: Pull, expectedRef?: string) {
  if (pr.base.ref !== "main" || pr.head.repo?.full_name !== repository ||
    (expectedRef && pr.head.ref !== expectedRef) || !/^writer\/[a-f0-9]{64}$/.test(pr.head.ref)) {
    throw new WriterError(409, "발행 PR의 대상 저장소 또는 브랜치가 일치하지 않습니다.")
  }
}

async function fileAt(api: GitHubApi, path: string, ref: string) {
  const file = await api<{ sha: string; type: string } | null>(`/contents/${path}?ref=${ref}`, undefined, 404)
  if (file && (file.type !== "file" || !file.sha)) {
    throw new WriterError(409, "글 주소에 일반 파일이 아닌 항목이 있습니다.")
  }
  return file
}

export async function deletePost(token: GitHubAccess, request: ArticleRef & { sha: string }): Promise<Publication> {
  const api = typeof token === "string" ? client(token) : token
  const path = postPath(request)
  const { slug, language, sha } = request
  const main = await api<MainCommit>("/commits/main")
  // 확인 창 이후 변경된 글이나 비공개로 전환된 글을 삭제하지 않는다.
  const current = await readArticle(api, request, main.sha)
  if (current.source?.sha !== sha) throw new WriterError(409, "원문이 변경됐습니다. 다시 열어 내용을 확인해 주세요.")

  const branch = `writer/${await digest("SHA-256", "delete:" + path + ":" + sha)}`
  const pulls = await api<Pull[]>(`/pulls?state=open&base=main&head=devy1540:${branch}`)
  const pull = pulls[0]
  if (pull) {
    validatePull(pull, branch)
    if (pulls.length !== 1 || pull.state !== "open") throw new WriterError(409, "기존 삭제 PR을 확인해 주세요.")
  }
  return submitChange(api, {
    path, slug, branch, main, pull, sha, previous: sha, change: { kind: "removed" },
    title: `docs(blog): ${language} ${slug} 글 삭제`,
  })
}

export async function publishPost(token: GitHubAccess, draft: WriterDraft, raw: string): Promise<Publication> {
  const { id, slug, revision, publication } = draft
  if (!slugPattern.test(slug) || !Number.isSafeInteger(revision) || revision < 0) {
    throw new WriterError(400, "글 주소와 초안 버전을 확인해 주세요.")
  }
  if (publication && publication.slug !== slug) throw new WriterError(409, "발행한 글의 주소는 변경할 수 없습니다.")

  const api = typeof token === "string" ? client(token) : token
  if (draft.source && draft.source.slug !== slug) throw new WriterError(409, "기존 글의 주소는 변경할 수 없습니다.")
  const path = postPath(draft.source ?? { language: "ko", slug })
  const branch = `writer/${await digest("SHA-256", id + ":" + revision)}`
  // GitHub의 파일 SHA는 UTF-8 바이트 길이를 포함한 Git blob ID다.
  const sha = await digest("SHA-1", `blob ${encoder.encode(raw).length}\0${raw}`)
  const title = `docs(blog): ${slug} 글 ${publication || draft.source ? "수정" : "발행"}`

  let expected = publication?.sha ?? draft.source?.sha
  const pulls = await api<Pull[]>(`/pulls?state=all&base=main&head=devy1540:${branch}`)
  if (pulls.length > 1) throw new WriterError(409, "발행 PR이 여러 개입니다. GitHub에서 확인해 주세요.")
  let pull: Pull | undefined = pulls[0]
  if (pull) {
    validatePull(pull, branch)
    if (!pull.merged_at && pull.state === "closed") throw new WriterError(409, "발행 PR이 닫혔습니다. 초안을 다시 저장한 뒤 발행해 주세요.")
  }

  if (publication && !publication.merged && (!pull || publication.url !== pullPrefix + pull.number)) {
    const number = publication.url.slice(pullPrefix.length)
    if (!publication.url.startsWith(pullPrefix) || !/^[1-9]\d*$/.test(number)) throw new WriterError(409, "이전 발행 PR 주소가 잘못되었습니다.")
    const previous = await api<Pull>(`/pulls/${number}`)
    validatePull(previous)
    if (!previous.merged_at && previous.state === "closed") {
      // 취소된 PR은 발행 전의 부모 커밋을 기준으로 변경 충돌을 검사한다.
      const head = await api<{ parents: { sha: string }[]; files: Change[] }>(`/commits/${previous.head.sha}`)
      const [parent] = head.parents
      const [file] = head.files
      if (head.parents.length !== 1 || !parent || head.files.length !== 1 || file?.filename !== path ||
        file.sha !== publication.sha || !["added", "modified"].includes(file.status)) {
        throw new WriterError(409, "닫힌 PR의 원래 글을 확인하지 못했습니다. GitHub에서 확인해 주세요.")
      }
      expected = (await fileAt(api, path, parent.sha))?.sha
    } else if (!previous.merged_at && publication.sha !== sha) {
      throw new WriterError(409, "이전 발행 PR이 아직 열려 있습니다. 병합이 끝난 후 다시 발행해 주세요.")
    } else if (publication.sha === sha) pull = previous
  }
  const main = await api<MainCommit>("/commits/main")
  const current = await fileAt(api, path, main.sha)
  if (pull?.merged_at && current?.sha === sha) {
    return { slug, sha, url: pullPrefix + pull.number, merged: true, autoMerge: false }
  }
  const resuming = pull && !pull.merged_at && publication?.url === pullPrefix + pull.number
  if (resuming && publication.sha !== sha) throw new WriterError(409, "이전 발행 PR의 병합이 끝난 후 다시 발행해 주세요.")
  if (!resuming && current?.sha !== expected) {
    throw new WriterError(409, publication || draft.source ? "GitHub에서 글이 변경되거나 삭제되어 덮어쓰지 않았습니다." : "이미 사용 중인 글 주소입니다.")
  }
  if (!publication && current?.sha === sha) throw new WriterError(409, "이미 반영된 내용과 같습니다.")
  if (publication && !resuming && current?.sha === sha) {
    if (sha !== publication.sha) throw new WriterError(409, "이미 반영된 내용과 같습니다.")
    return { ...publication, merged: true }
  }
  if (pull?.merged_at) throw new WriterError(409, "이미 병합한 버전과 내용이 다릅니다. 초안을 다시 저장해 주세요.")

  return submitChange(api, {
    path, slug, branch, main, pull, title, sha, previous: current?.sha,
    change: { kind: current ? "modified" : "added", raw },
  })
}

export async function readSettings(token: GitHubAccess, version = "main"): Promise<SettingsSnapshot> {
  const api = typeof token === "string" ? client(token) : token
  const file = await api<{ type: string; path: string; sha: string; encoding: string; content: string }>(
    `/contents/${settingsPath}?ref=${encodeURIComponent(version)}`,
  )
  if (file.path !== settingsPath || file.type !== "file" || !/^[a-f0-9]{40}$/.test(file.sha) || file.encoding !== "base64") {
    throw new WriterError(409, "GitHub 설정 파일을 확인해 주세요.")
  }
  const raw = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(file.content), c => c.charCodeAt(0)))
  return { settings: parseSettings(raw), version: file.sha }
}

export async function publishSettings(token: GitHubAccess, input: unknown) {
  const api = typeof token === "string" ? client(token) : token
  const main = await api<MainCommit>("/commits/main")
  const current = await readSettings(api, main.sha)
  const next = await prepareSettings(input, current)
  const previous = current.settings.image
  const image = next.settings.image
  if ((previous || image) && (await fileAt(api, imageFile, main.sha))?.sha !== (previous || undefined)) {
    throw new WriterError(409, "GitHub의 공유 이미지가 설정과 다릅니다. 파일을 확인해 주세요.")
  }

  // Use one branch per base version to prevent two tabs from publishing conflicting settings.
  let branch = `writer/${await digest("SHA-256", settingsPath + ":" + current.version)}`
  let pull: Pull | undefined
  // A closed PR may leave its branch behind. Start a new branch without overwriting it.
  for (;;) {
    const [latest] = await api<Pull[]>(`/pulls?state=all&base=main&head=devy1540:${branch}&per_page=1`)
    if (!latest) break
    validatePull(latest, branch)
    if (latest.state === "open") {
      pull = latest
      break
    }
    branch = `writer/${await digest("SHA-256", branch + ":" + latest.number)}`
  }
  return submitChange(api, {
    path: settingsPath, slug: "settings", title: "docs(blog): 블로그 기본 정보와 공유 설정 변경",
    main, branch, pull, previous: current.version, sha: next.version,
    change: { kind: "modified", raw: serializeSettings(next.settings) },
    imageChange: image === previous ? undefined : { previous, image, upload: next.upload },
  })
}

interface FileChange {
  imageChange?: { previous: string; image: string; upload?: string }
  path: string
  slug: string
  branch: string
  main: MainCommit
  pull?: Pull
  title: string
  sha: string
  previous?: string
  change: { kind: "removed" } | { kind: "added" | "modified"; raw: string }
}

async function submitChange(api: GitHubApi, input: FileChange): Promise<Publication> {
  const { path, slug, branch, main, title, sha, previous, change, imageChange } = input
  let { pull } = input
  const remove = change.kind === "removed"
  // 완성된 커밋에만 새 브랜치를 연결한다. 중단 후 재시도 시 기존 브랜치를 덮어쓰지 않는다.
  async function createBranch() {
    const ref = await api<{ object: { sha: string } } | null>(`/git/ref/heads/${branch}`, undefined, 404)
    if (ref) return ref.object.sha
    const entries: { path: string; mode: string; type: string; sha?: string | null; content?: string }[] = [
      { path, mode: "100644", type: "blob", ...(remove ? { sha: null } : { content: change.raw }) },
    ]
    if (imageChange) {
      const blob = imageChange.image ? await api<{ sha: string }>("/git/blobs", {
        encoding: "base64", content: imageChange.upload,
      }) : null
      if ((blob?.sha ?? "") !== imageChange.image) throw new WriterError(409, "이미지 업로드 결과가 다릅니다.")
      entries.push({ path: imageFile, mode: "100644", type: "blob", sha: blob?.sha ?? null })
    }
    const tree = await api<{ sha: string }>("/git/trees", {
      base_tree: main.commit.tree.sha,
      tree: entries,
    })
    const commit = await api<{ sha: string }>("/git/commits", {
      message: title, tree: tree.sha, parents: [main.sha],
    })
    await api("/git/refs", { ref: "refs/heads/" + branch, sha: commit.sha })
    return commit.sha
  }

  const head = pull?.head.sha ?? await createBranch()
  const diff = await api<{ ahead_by: number; merge_base_commit: { sha: string }; files: Change[] }>(
    `/compare/${main.sha}...${head}`,
  )
  const file = diff.files.find(f => f.filename === path)
  if (imageChange) {
    const uploaded = diff.files.find(f => f.filename === imageFile)
    const kind = !imageChange.image ? "removed" : imageChange.previous ? "modified" : "added"
    if (uploaded?.status !== kind || (imageChange.image && uploaded.sha !== imageChange.image)) {
      throw new WriterError(409, "공유 이미지 변경이 요청과 다릅니다. 기존 PR을 확인해 주세요.")
    }
  }
  if (diff.ahead_by !== 1 || diff.files.length !== (imageChange ? 2 : 1) || file?.filename !== path || file.status !== change.kind ||
    (!remove && file.sha !== sha)) {
    if (pull && path === settingsPath) throw new WriterError(409, `다른 설정 변경 요청이 있습니다. GitHub PR #${pull.number}을 확인해 주세요.`)
    throw new WriterError(409, "브랜치의 변경 내용이 요청과 다릅니다. GitHub에서 확인해 주세요.")
  }
  if (diff.merge_base_commit.sha !== main.sha && previous !== (await fileAt(api, path, diff.merge_base_commit.sha))?.sha) {
    throw new WriterError(409, "요청 후 GitHub에서 글이 변경되었습니다. GitHub에서 확인해 주세요.")
  }
  if (!pull) {
    pull = await api<Pull>("/pulls", {
      head: branch, base: "main", title,
      body: path === settingsPath
        ? "## 목적\n블로그 설정을 반영합니다.\n\n## 내용(의도 포함)\n홈과 검색 및 공유 화면의 정보를 동기화합니다.\n\n## 성공기준\n- 설정과 요청한 이미지 외에는 변경이 없습니다.\n- CI에서 빌드 및 SEO 검사를 통과합니다."
        : `## 목적\n블로그 글을 ${remove ? "삭제" : "반영"}합니다.\n\n## 내용(의도 포함)\n\`${path}\` ${remove ? "파일만 삭제하고 다른 언어의 글과 초안은 유지합니다." : "파일에 발행할 글을 저장합니다."}\n\n## 성공기준\n- 글 파일 하나만 변경됩니다.\n- 필수 ci 검사를 통과합니다.`,
    })
    validatePull(pull, branch)
    if (pull.head.sha !== head) throw new WriterError(409, "발행 도중 브랜치가 변경되었습니다. GitHub에서 확인해 주세요.")
  }
  const result = { slug, sha, url: pullPrefix + pull.number, merged: !!pull.merged_at, autoMerge: !!pull.auto_merge }
  if (result.merged || result.autoMerge) return result
  try {
    const response = await api<MergeResult>("/graphql", {
      query: enableAutoMerge,
      variables: { input: { pullRequestId: pull.node_id, expectedHeadOid: head, mergeMethod: "SQUASH", commitHeadline: title } },
    })
    const status = response.data?.enablePullRequestAutoMerge?.pullRequest
    return { ...result, merged: !!status?.merged, autoMerge: !!status?.autoMergeRequest }
  } catch {
    return result
  }
}
