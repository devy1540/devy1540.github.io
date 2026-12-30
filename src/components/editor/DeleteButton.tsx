import { useEffect, useRef, useState } from "react"
import { ExternalLink, Trash2 } from "lucide-react"
import { AppLink } from "@/components/AppLink"
import { Button } from "@/components/ui/button"
import { SkeletonGroup, SkeletonLines } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { localWriter, writerRequest } from "@/lib/admin/writer"
import { postPath } from "@/lib/i18n-routing"
import { getAllPosts, getPostSearchText, loadPostSearch } from "@/lib/posts"
import { READING_GUIDES } from "@/data/reading-guides"
import type { ArticleRef, DeleteResult, DeleteTarget, WriterDraft } from "@/types/writer"

type Target =
  | { kind: "post"; post: ArticleRef & { title: string } }
  | { kind: "draft"; draft: WriterDraft; onDeleted: () => void }

interface Reference { title: string; path: string }

async function references({ language, slug }: ArticleRef): Promise<Reference[] | null> {
  await loadPostSearch(language)
  const texts = getPostSearchText(language)
  if (!texts) return null
  const link = new RegExp(`(?:^|[("'\\s])${language === "en" ? "(?:/en)?" : ""}/posts/${slug}(?=[/?#)"'\\s]|$)`)
  const links = getAllPosts(language)
    .filter(p => p.slug !== slug && !p.draft && link.test(texts[p.slug] ?? ""))
    .map(p => ({ title: p.title, path: postPath(p.slug, language) }))
  for (const guide of READING_GUIDES) {
    if (guide.slugs.includes(slug)) links.push({ title: "홈 · " + guide.title[language], path: language === "en" ? "/en/" : "/" })
  }
  return links
}

export function DeleteButton(props: Target) {
  const [open, setOpen] = useState(false)
  const draft = props.kind === "draft"
  const name = draft ? props.draft.title || "제목 없는 글" : props.post.title
  const label = draft ? "초안 삭제" : "공개 글 삭제"
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
      <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive pointer-coarse:min-h-11"
        aria-label={`${label} · ${draft ? "" : props.post.language.toUpperCase() + " "}${name}`}>
        <Trash2 /><span className="max-sm:sr-only">{draft ? "초안 삭제" : "삭제"}</span>
      </Button>
    </DialogTrigger>
    {open && <DeleteDialog target={props} close={() => setOpen(false)} />}
  </Dialog>
}

function DeleteDialog({ target, close }: { target: Target; close: () => void }) {
  const post = target.kind === "post" ? target.post : null
  const [preview, setPreview] = useState<DeleteTarget>()
  const [links, setLinks] = useState<Reference[] | null>()
  const [confirmation, setConfirmation] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<DeleteResult>()
  const submitting = useRef(false)
  const language = post?.language
  const slug = post?.slug
  useEffect(() => {
    if (!language || !slug) return
    let active = true
    const ref = { language, slug }
    Promise.all([writerRequest<DeleteTarget>("delete-preview", ref), references(ref)]).then(([data, incoming]) => {
      if (!active) return
      if (data.language !== language || data.slug !== slug || !data.sha) throw new Error("삭제할 글을 확인하지 못했습니다.")
      setPreview(data)
      setLinks(incoming)
    }).catch(reason => {
      if (active) setError(reason instanceof Error ? reason.message : "원문을 확인할 수 없습니다.")
    })
    return () => { active = false }
  }, [language, slug])

  const ready = !post || !!preview
  const name = target.kind === "draft" ? target.draft.title || "제목 없는 글" : preview?.title ?? target.post.title
  const action = target.kind === "draft" ? "초안 삭제" : localWriter ? "로컬 글 삭제" : "공개 글 삭제 요청"
  async function remove() {
    if (!ready || confirmation !== "삭제" || submitting.current) return
    submitting.current = true
    setBusy(true)
    setError("")
    try {
      if (target.kind === "draft") {
        const { id, revision } = target.draft
        await writerRequest("delete-draft", { id, revision, confirmation })
        target.onDeleted()
      } else if (preview) {
        const reply = await writerRequest<DeleteResult>("delete-post", { language, slug, sha: preview.sha, confirmation })
        if ("deleted" in reply) window.location.assign("/admin/")
        else setResult(reply)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "삭제에 실패했습니다.")
      setConfirmation("")
      submitting.current = false
    } finally {
      setBusy(false)
    }
  }

  if (result && "url" in result) return <DialogContent>
    <DialogHeader>
      <DialogTitle>삭제 PR을 만들었습니다</DialogTitle>
      <DialogDescription>{result.merged ? "병합됐습니다. 배포가 끝나면 글이 사라집니다."
        : result.autoMerge ? "필수 검사를 통과하면 자동으로 병합됩니다. 배포가 끝나면 글이 사라집니다."
        : "자동 병합을 설정하지 못했습니다. GitHub에서 검사 결과를 확인하고 병합해 주세요."}</DialogDescription>
    </DialogHeader>
    <DialogFooter>
      <Button asChild variant="outline"><a href={result.url} target="_blank" rel="noopener noreferrer">삭제 PR 보기<ExternalLink /></a></Button>
      <Button onClick={close}>확인</Button>
    </DialogFooter>
  </DialogContent>

  return <DialogContent className="max-h-[90dvh] overflow-auto" showCloseButton={!busy}
    onEscapeKeyDown={e => { if (busy) e.preventDefault() }} onInteractOutside={e => { if (busy) e.preventDefault() }}>
    <DialogHeader>
      <DialogTitle>{target.kind === "draft" ? "비공개 초안을 삭제할까요?" : localWriter ? "로컬 글을 삭제할까요?" : "공개 글을 삭제할까요?"}</DialogTitle>
      <DialogDescription>
        {target.kind === "draft" ? "저장된 초안만 즉시 삭제합니다. 복구할 수 없습니다. 공개된 글과 진행 중인 PR은 유지됩니다."
          : localWriter ? "이 컴퓨터의 테스트 블로그에서만 숨깁니다. 저장소와 운영 블로그는 그대로 유지됩니다."
          : "선택한 언어의 글 하나만 삭제하는 PR을 만듭니다. 번역본과 비공개 초안, Git 기록은 유지됩니다."}
      </DialogDescription>
    </DialogHeader>
    <div className="min-w-0 space-y-1 wrap-anywhere">
      <strong>{name}</strong>
      {post && <p className="text-sm text-muted-foreground">{post.language === "ko" ? "한국어" : "영어"} · {postPath(post.slug, post.language)}</p>}
    </div>
    {post && !preview && !error && (
      <SkeletonGroup label="원문과 연결된 글을 확인하는 중">
        <SkeletonLines count={2} />
      </SkeletonGroup>
    )}
    {links === null && <p className="text-sm">이 글을 연결한 다른 글을 확인하지 못했습니다.</p>}
    {links && links.length > 0 && <div className="space-y-2 text-sm">
      <p>이 글을 연결한 페이지가 있습니다. 링크가 깨지면 자동 검사가 실패할 수 있습니다.</p>
      <ul className="list-disc space-y-1 pl-5">{links.map(item => <li key={item.path}>
        <AppLink to={item.path} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{item.title}</AppLink>
      </li>)}</ul>
    </div>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <label className="grid gap-2 text-sm">확인하려면 ‘삭제’를 입력해 주세요.
      <Input aria-label="삭제 확인 문구" autoComplete="off" disabled={!ready || busy}
        value={confirmation} onChange={event => setConfirmation(event.target.value)} />
    </label>
    <DialogFooter>
      <Button variant="outline" disabled={busy} onClick={close}>취소</Button>
      <Button variant="destructive" disabled={!ready || busy || confirmation !== "삭제"} onClick={() => void remove()}>
        {busy ? "처리 중…" : action}
      </Button>
    </DialogFooter>
  </DialogContent>
}
