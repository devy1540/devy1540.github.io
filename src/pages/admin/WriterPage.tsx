import { useCallback, useRef, useState } from "react"
import { ArrowLeft, ExternalLink, Eye, LockKeyhole, Pencil, Plus, X } from "lucide-react"
import { AppLink } from "@/components/AppLink"
import { PageContainer } from "@/components/PageContainer"
import { PostMarkdown } from "@/components/PostMarkdown"
import { TableOfContents } from "@/components/TableOfContents"
import { PostEditor } from "@/components/editor/PostEditor"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { useAppNavigate } from "@/hooks/useAppNavigate"
import { useMetaTags } from "@/hooks/useMetaTags"
import { githubCliWriter, localPublications, localWriter, publishDraft, type WriterDraft } from "@/lib/admin/writer"
import { getReadingMinutes } from "@/lib/reading-time"
import { postPath } from "@/lib/i18n-routing"
import type { Publication } from "@/types/writer"
import { useWriterDraft, writerError } from "./WriterDraft"

function PublicationStatus({ publication }: { publication: Publication }) {
  const message = publication.merged
    ? "GitHub에 병합됐습니다. 배포가 끝나면 블로그에 반영됩니다."
    : publication.autoMerge
      ? "검사를 통과하면 자동으로 병합되고 배포가 시작됩니다."
      : "자동 병합이 설정되지 않았습니다. GitHub에서 검사 결과를 확인하고 직접 병합해 주세요."
  return (
    <div className="space-y-1 text-sm">
      <a className="inline-flex items-center gap-1 font-medium underline underline-offset-4"
        href={publication.url} target="_blank" rel="noopener noreferrer">
        GitHub에서 공개 PR 보기 <ExternalLink aria-hidden className="size-3.5" />
      </a>
      <p className="text-muted-foreground">{message}</p>
    </div>
  )
}

function LoginLink() {
  return <Button asChild variant="outline" size="sm">
    <AppLink to="/admin/" target="_blank" rel="noopener noreferrer">새 탭에서 로그인 <ExternalLink aria-hidden /></AppLink>
  </Button>
}

const statusLabels = {
  new: "비공개 초안",
  dirty: "편집 중",
  saving: "저장 중…",
  saved: "저장됨",
  copying: "사본 저장 중…",
}

export function WriterPage({ initial }: { initial: WriterDraft }) {
  useMetaTags({ title: "글쓰기", noindex: true })
  const { draft, status, edit, save, saveCopy } = useWriterDraft(initial)
  const language = draft.source?.language ?? "ko"
  const existing = draft.source || draft.publication
  const publishLabel = localWriter ? "로컬 발행" : existing ? "다시 발행" : githubCliWriter ? "GitHub 발행" : "발행하기"
  const [preview, setPreview] = useState(false)
  const [publishOpen, setPublishOpen] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  const onChange = useCallback((markdown: string) => edit({ markdown }), [edit])

  return (
    <div className="post-page-layout relative" inert={status === "copying"}>
      <PageContainer as="article" variant="article" className="post-article-centered min-w-0">
        <div className="mb-6 flex flex-wrap items-center gap-1 sm:gap-1.5 [&_a]:pointer-coarse:min-h-11 [&_button]:pointer-coarse:min-h-11">
          <Button asChild variant="ghost" size="sm" className="-ml-2 mr-auto has-[>svg]:px-2 sm:-ml-3">
            <AppLink to="/admin/"><ArrowLeft className="sm:mr-2" />목록으로</AppLink>
          </Button>
          {!preview && (
            <Button variant="ghost" size="sm" className="max-sm:px-1.5"
              disabled={status === "saving" || status === "new"} onClick={() => void save()}>
              임시 저장
            </Button>
          )}
          <Button variant="outline" size="sm" className="max-sm:has-[>svg]:px-1.5"
            onClick={() => setPreview(!preview)}>
            {preview ? <Pencil className="max-sm:hidden" /> : <Eye className="max-sm:hidden" />}
            {preview ? "편집으로" : "미리보기"}
          </Button>
          <Button size="sm" className="max-sm:px-1.5" disabled={!draft.title.trim() || !draft.markdown.trim()}
            onClick={() => setPublishOpen(true)}>{publishLabel}</Button>
        </div>
        {typeof status === "object" && !publishOpen && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>
              <p>{status.error}</p>
              <div className="mt-1 flex flex-wrap gap-2 text-foreground">
                {status.needsLogin && <LoginLink />}
                <Button variant="outline" size="sm" onClick={() => void save()}>다시 시도</Button>
                {!status.needsLogin && <Button variant="outline" size="sm" onClick={() => void saveCopy()}>사본으로 저장</Button>}
              </div>
            </AlertDescription>
          </Alert>
        )}
        <header className="mb-8">
          {draft.source && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="secondary">{language === "en" ? "영어" : "한국어"} 글 수정</Badge>
              {draft.source.series && <span>{draft.source.series} {draft.source.seriesOrder && `· ${draft.source.seriesOrder}편`}</span>}
              <AppLink className="underline underline-offset-4" to={postPath(draft.slug, language)} target="_blank" rel="noopener noreferrer">원문 보기</AppLink>
            </div>
          )}
          <h1 className="mb-3 text-3xl font-bold tracking-tight">
            {preview ? draft.title || "제목 없는 글" : (
              <textarea aria-label="글 제목" placeholder="제목을 입력하세요" rows={1} maxLength={200}
                className="block field-sizing-content w-full resize-none bg-transparent outline-none placeholder:text-muted-foreground focus:shadow-[0_1px_var(--border)]"
                value={draft.title} onChange={event => edit({ title: event.target.value.replace(/[\r\n]+/g, " ") })}
                onKeyDown={event => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return
                  event.preventDefault()
                  body.current?.querySelector<HTMLElement>('[contenteditable="true"], textarea')?.focus()
                }} />
            )}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <time dateTime={draft.date}>{draft.date}</time><span aria-hidden>·</span>
            <span>{getReadingMinutes(draft.markdown)}분 읽기</span>
            {!preview && (
              <>
                <span aria-hidden>·</span>
                <span className="flex items-center gap-1" role="status">
                  <LockKeyhole className="size-3" />
                  {typeof status === "object" ? "저장 실패" : statusLabels[status]}
                </span>
              </>
            )}
          </div>
          <WriterTags tags={draft.tags} preview={preview} onChange={tags => edit({ tags })} />
          {!preview && draft.publication && (
            <div className="mt-4"><PublicationStatus publication={draft.publication} /></div>
          )}
        </header>
        {preview && <Separator className="mb-8" />}
        <div ref={body}>
          <PostEditor markdown={draft.markdown} onChange={onChange} preview={preview}>
            <PostMarkdown content={draft.markdown} language={language} />
          </PostEditor>
        </div>
      </PageContainer>
      <div className="post-toc-layer"><TableOfContents live /></div>
      {publishOpen && (
        <WriterPublishDialog draft={draft} onClose={() => setPublishOpen(false)}
          onPublish={async (slug, description) => {
            if (draft.slug !== slug || draft.description !== description) edit({ slug, description })
            const saved = await save()
            if (!saved) {
              setPublishOpen(false)
              return null
            }
            return publishDraft(saved)
          }} />
      )}
    </div>
  )
}

function WriterTags({ tags, preview, onChange }: {
  tags: string[]
  preview: boolean
  onChange: (tags: string[]) => void
}) {
  const [adding, setAdding] = useState(false)
  if (preview && !tags.length) return null
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {tags.map(tag => preview ? <Badge key={tag} variant="secondary">{tag}</Badge> : (
        <Badge key={tag} asChild variant="secondary">
          <button aria-label={`${tag} 태그 삭제`} onClick={() => onChange(tags.filter(value => value !== tag))}>
            <span className="truncate">{tag}</span><X className="opacity-60" />
          </button>
        </Badge>
      ))}
      {!preview && tags.length < 30 && (adding ? (
        <input autoFocus aria-label="태그 입력" placeholder="태그 입력" maxLength={40}
          className="w-32 border-b bg-transparent text-sm outline-none focus:border-ring"
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return
            if (event.key === "Escape") event.currentTarget.value = ""
            if (["Enter", "Escape", ","].includes(event.key)) {
              event.preventDefault()
              event.currentTarget.blur()
            }
          }}
          onBlur={event => {
            const tag = event.target.value.trim()
            if (tag && !tags.includes(tag)) onChange([...tags, tag])
            setAdding(false)
          }} />
      ) : (
        <button className="flex items-center gap-1 px-1 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => setAdding(true)}><Plus className="size-3" />태그 추가</button>
      ))}
    </div>
  )
}

function WriterPublishDialog({ draft, onClose, onPublish }: {
  draft: WriterDraft
  onClose: () => void
  onPublish: (slug: string, description: string) => Promise<string | Publication | null>
}) {
  const navigate = useAppNavigate()
  const publishedSlug = draft.source?.slug ?? draft.publication?.slug ?? (Array.from(localPublications.values()).includes(draft.id) ? draft.slug : undefined)
  const [slug, setSlug] = useState(publishedSlug ?? draft.slug)
  const [description, setDescription] = useState(() => publishedSlug ? draft.description : draft.description || draft.markdown
    .trim().split(/\n\s*\n/)[0]!.replace(/^#+\s+/, "").replace(/[*`]/g, "").replace(/\\?\r?\n/g, " ").slice(0, 180))
  const [result, setResult] = useState<Publication | null>(null)
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState<ReturnType<typeof writerError> | null>(null)
  const submitting = useRef(false)
  const valid = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)

  async function submit() {
    if (!valid || submitting.current) return
    submitting.current = true
    setPublishing(true)
    setError(null)
    try {
      const response = await onPublish(slug, description.trim())
      if (!response) return
      if (typeof response === "string") {
        if (!localWriter || response !== postPath(slug, draft.source?.language ?? "ko")) throw new Error("발행 응답을 확인해 주세요.")
        window.location.assign(response)
      } else {
        setResult(response)
      }
    } catch (reason) {
      setError(writerError(reason, "글을 발행하지 못했습니다."))
      submitting.current = false
      setPublishing(false)
    }
  }

  if (result) return (
    <Dialog open onOpenChange={open => { if (!open) void navigate("/admin/") }}>
      <DialogContent className="sm:max-w-[430px]">
        <DialogHeader>
          <DialogTitle>GitHub에 글을 공개했습니다</DialogTitle>
          <DialogDescription className="wrap-anywhere">{draft.title}</DialogDescription>
        </DialogHeader>
        <PublicationStatus publication={result} />
        <DialogFooter>
          <Button asChild><AppLink to="/admin/">내 글로 돌아가기</AppLink></Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )

  return (
    <Dialog open onOpenChange={open => { if (!open && !publishing) onClose() }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[430px]" showCloseButton={!publishing}>
        <DialogHeader>
          <DialogTitle>{localWriter ? "로컬 발행" : publishedSlug ? "수정한 글을 다시 발행할까요?" : "GitHub에 공개할까요?"}</DialogTitle>
          <DialogDescription>
            {localWriter
              ? "이 컴퓨터의 테스트 블로그에만 반영됩니다. GitHub에는 올라가지 않습니다."
              : "확인하면 원문이 GitHub에 즉시 공개됩니다. 검사를 통과하고 PR이 병합되면 블로그 배포가 시작됩니다."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid min-w-0 gap-4">
          <strong className="wrap-anywhere">{draft.title}</strong>
          <label className="grid gap-1.5 text-sm font-medium">
            글 주소
            <Input value={slug} placeholder="my-first-post" maxLength={100} required readOnly={!!publishedSlug} disabled={publishing}
              aria-describedby="slug-hint" aria-invalid={!!slug && !valid} onChange={event => setSlug(event.target.value)} />
          </label>
          <p id="slug-hint" className="-mt-2 wrap-anywhere text-xs text-muted-foreground">
            {valid ? postPath(slug, draft.source?.language ?? "ko") : "영문 소문자와 숫자를 하이픈으로 연결해 주세요."}
            {publishedSlug && " · 기존 주소와 작성일은 유지됩니다."}
          </p>
          <label className="grid gap-1.5 text-sm font-medium">
            요약
            <textarea value={description} rows={3} maxLength={500} disabled={publishing}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 font-normal shadow-xs focus-visible:ring-2 focus-visible:ring-ring"
              onChange={event => setDescription(event.target.value)} />
          </label>
          {error && <div role="alert" className="space-y-2 text-sm">
            <p className="text-destructive">{error.error}</p>
            {error.needsLogin && <LoginLink />}
          </div>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={publishing} onClick={onClose}>취소</Button>
            <Button type="button" onClick={() => void submit()} disabled={!valid || publishing}>
              {publishing ? "발행 중…" : localWriter ? "로컬에 발행" : "GitHub에 공개"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
