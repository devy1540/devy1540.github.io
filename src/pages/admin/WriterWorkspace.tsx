import { lazy, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { PenLine, Settings } from "lucide-react"
import { AppLink } from "@/components/AppLink"
import { PageContainer } from "@/components/PageContainer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAppNavigate } from "@/hooks/useAppNavigate"
import { editArticle, editPath, githubCliWriter, listDrafts, localWriter, localPublications, type WriterDraft } from "@/lib/admin/writer"
import { getAllPosts } from "@/lib/posts"
import { postPath } from "@/lib/i18n-routing"
import { Input } from "@/components/ui/input"
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton"
import { DeleteButton } from "@/components/editor/DeleteButton"
import { WriterSkeleton } from "./WriterSkeleton"

const WriterPage = lazy(() => import("./WriterPage").then(m => ({ default: m.WriterPage })))

function useDrafts() {
  const [data, setData] = useState<WriterDraft[] | string>()
  useEffect(() => {
    let active = true
    listDrafts().then(drafts => {
      if (active) setData(drafts)
    }).catch((error: unknown) => {
      if (active) setData(error instanceof Error ? error.message : "초안을 불러오지 못했습니다.")
    })
    return () => { active = false }
  }, [])
  return data
}

function AccessError({ error }: { error: string }) {
  return <PageContainer variant="article">
    <h1 className="mb-3 text-xl font-bold">글쓰기 권한을 확인해 주세요</h1>
    <p role="alert">{error}</p>
    <p className="mt-3 text-sm text-muted-foreground">{localWriter ? "이 Mac의 ~/.local/share/devy-writer/login.txt에 있는 일회용 주소를 열어 주세요." : "다시 로그인한 후 시도해 주세요."}</p>
  </PageContainer>
}

function StartDraft() {
  const navigate = useAppNavigate()
  const [newId] = useState(() => crypto.randomUUID())
  useEffect(() => {
    void navigate(`/admin/write/?id=${newId}`, { replace: true, viewTransition: false })
  }, [navigate, newId])
  return <WriterSkeleton />
}

export function OpenWriter() {
  const [params] = useSearchParams()
  const id = params.get("id")
  const edit = params.get("edit")
  if (edit !== null) {
    const [language, slug] = edit.split("/")
    if ((language !== "ko" && language !== "en") || !slug || edit !== `${language}/${slug}`) {
      return <AppLink to="/admin/">잘못된 글 주소입니다. 목록으로 돌아가기</AppLink>
    }
    return <OpenArticle key={edit} language={language} slug={slug} />
  }
  if (!id) return <StartDraft />
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)) {
    return <AppLink to="/admin/">잘못된 글 주소입니다. 목록으로 돌아가기</AppLink>
  }
  return <OpenDraft key={id} id={id} />
}

function OpenArticle({ language, slug }: { language: "ko" | "en"; slug: string }) {
  const [data, setData] = useState<WriterDraft | string>()
  useEffect(() => {
    let active = true
    editArticle({ language, slug }).then(draft => {
      if (active) setData(draft)
    }).catch((error: unknown) => {
      if (active) setData(error instanceof Error ? error.message : "글을 불러오지 못했습니다.")
    })
    return () => { active = false }
  }, [language, slug])
  if (typeof data === "string") return <PageContainer variant="article">
    <p role="alert">{data}</p>
    <AppLink className="underline" to="/admin/">내 글로 돌아가기</AppLink>
  </PageContainer>
  return data ? <WriterPage initial={data} /> : <WriterSkeleton editing />
}

function OpenDraft({ id }: { id: string }) {
  const drafts = useDrafts()
  if (drafts === undefined) return <WriterSkeleton />
  if (typeof drafts === "string") return <AccessError error={drafts} />
  const initial = drafts.find(draft => draft.id === id) ?? {
    id, revision: 0, title: "", date: new Date().toISOString().slice(0, 10),
    tags: [], markdown: "", slug: "", description: "",
  }
  return <WriterPage initial={initial} />
}

export function DraftListSkeleton() {
  return <PageContainer variant="article">
    <SkeletonGroup label="로그인 확인 중">
      <div className="flex flex-wrap gap-2">
        <Skeleton className="mr-auto h-8 w-14" />
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-28" />
      </div>
      <Skeleton className="mt-2 mb-6 h-5 w-full max-w-md" />
      <Skeleton className="mb-3 h-7 w-24" />
      <DraftRowSkeleton />
      <Skeleton className="mt-10 mb-4 h-7 w-40" />
      <Skeleton className="h-9 w-full" />
    </SkeletonGroup>
  </PageContainer>
}

export function DraftList() {
  const data = useDrafts()
  if (typeof data === "string") return <AccessError error={data} />
  return <PageContainer variant="article">
    <div className="flex flex-wrap items-center gap-2">
      <h1 className="mr-auto text-2xl font-bold tracking-tight">내 글</h1>
      <Button asChild size="sm"><AppLink to="/admin/write/"><PenLine />새 글 쓰기</AppLink></Button>
      <Button asChild variant="outline" size="sm"><AppLink to="/admin/?view=settings"><Settings />블로그 설정</AppLink></Button>
    </div>
    <p className="mt-2 mb-6 text-sm text-muted-foreground">
      {localWriter ? "이 컴퓨터에 저장한 글입니다. 로컬 발행본은 GitHub에 올라가지 않습니다."
        : githubCliWriter ? "초안은 이 Mac에 저장됩니다. 발행하면 GitHub에 원문이 공개됩니다."
        : "초안은 본인만 볼 수 있습니다. 발행을 요청하면 GitHub에 원문이 공개됩니다."}
    </p>
    <h2 className="mb-3 text-lg font-semibold">저장한 초안</h2>
    {data === undefined
      ? <SkeletonGroup label="초안을 불러오는 중"><DraftRowSkeleton /></SkeletonGroup>
      : <SavedDrafts data={data} />}
    <PublishedArticles />
  </PageContainer>
}

function DraftRowSkeleton() {
  return <div className="flex items-center gap-3 border-y py-4">
    <div className="flex h-12 min-w-0 flex-1 flex-col justify-center gap-2">
      <Skeleton className="h-4 w-3/4 max-w-72" />
      <Skeleton className="h-3 w-20" />
    </div>
    <Skeleton className="h-6 w-20" />
    <Skeleton className="h-8 w-8 sm:w-20" />
  </div>
}

function SavedDrafts({ data }: { data: WriterDraft[] }) {
  const [removed, setRemoved] = useState<string[]>([])
  const drafts = data.filter(draft => !removed.includes(draft.id))
  const published = new Map(Array.from(localPublications, ([path, id]) => [id, path]))
  return <>
    {removed.length > 0 && <p role="status" className="mb-3 text-sm text-muted-foreground">비공개 초안을 삭제했습니다.</p>}
    <ul className="divide-y border-y">
      {[...drafts].sort((a, b) => b.date.localeCompare(a.date)).map(draft => {
        const path = published.get(draft.id)
        return <li key={draft.id} className="flex items-center justify-between gap-3 py-4">
          <AppLink className="min-w-0 hover:underline" to={`/admin/write/?id=${draft.id}`}>
            <div className="truncate font-medium">{draft.title || "제목 없는 글"}</div>
            <time className="text-sm text-muted-foreground">{draft.date}</time>
            {draft.source && <span className="text-sm text-muted-foreground"> · {draft.source.language.toUpperCase()} 수정본</span>}
          </AppLink>
          <div className="flex shrink-0 items-center gap-1">
            {draft.publication ? <Button asChild variant="outline" size="sm"><a href={draft.publication.url} target="_blank" rel="noopener noreferrer">발행 PR 보기</a></Button> : path ? <Button asChild variant="outline" size="sm"><AppLink to={path}>발행본 보기</AppLink></Button>
              : <Badge variant="secondary">비공개 초안</Badge>}
            {!path && <DeleteButton kind="draft" draft={draft} onDeleted={() => setRemoved(prev => [...prev, draft.id])} />}
          </div>
        </li>
      })}
    </ul>
    {!drafts.length && <p className="py-7 text-center text-muted-foreground">아직 저장한 글이 없습니다.</p>}
  </>
}

function PublishedArticles() {
  const [query, setQuery] = useState("")
  const [language, setLanguage] = useState("all")
  const posts = useMemo(() => [...getAllPosts("ko"), ...getAllPosts("en")]
    .filter(post => !post.draft && (!post.publishDate || post.publishDate <= new Date().toISOString().slice(0, 10)))
    .sort((a, b) => b.date.localeCompare(a.date)), [])
  const needle = query.trim().toLowerCase()
  const visible = posts.filter(post => (language === "all" || language === post.language) &&
    [post.title, post.slug, post.series].some(field => field?.toLowerCase().includes(needle)))
  return <section className="mt-10" aria-labelledby="published-title">
    <h2 id="published-title" className="text-xl font-bold tracking-tight">기존 글 수정 및 삭제</h2>
    <div className="my-4 flex gap-2">
      <Input type="search" aria-label="기존 글 검색" placeholder="제목, 주소, 시리즈로 검색"
        value={query} onChange={event => setQuery(event.target.value)} />
      <select className="rounded-md border bg-background px-2 text-sm" aria-label="글 언어"
        value={language} onChange={event => setLanguage(event.target.value)}>
        <option value="all">모든 언어</option><option value="ko">한국어</option><option value="en">영어</option>
      </select>
    </div>
    {!visible.length && <p className="text-sm text-muted-foreground">일치하는 글이 없습니다.</p>}
    <ul className="divide-y">
      {visible.map(post => <li key={postPath(post.slug, post.language)} className="flex items-center justify-between gap-3 py-3">
        <div className="min-w-0">
          <AppLink to={postPath(post.slug, post.language)} className="line-clamp-2 font-medium hover:underline">{post.title}</AppLink>
          <p className="mt-1 text-xs text-muted-foreground">{post.language.toUpperCase()} · {post.date}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button asChild size="sm" variant="outline">
            <AppLink to={editPath(post)} aria-label={`${post.language.toUpperCase()} ${post.title} 수정하기`}>수정하기</AppLink>
          </Button>
          <DeleteButton kind="post" post={post} />
        </div>
      </li>)}
    </ul>
  </section>
}
