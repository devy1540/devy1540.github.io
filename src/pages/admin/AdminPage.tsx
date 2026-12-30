import { lazy, Suspense } from "react"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import { AppLink } from "@/components/AppLink"
import { PageContainer } from "@/components/PageContainer"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useHydratedSearchParams } from "@/hooks/useHydratedSearchParams"
import { useMetaTags } from "@/hooks/useMetaTags"
import { useAdminAuth } from "@/lib/admin/useAdminAuth"
import { githubCliWriter, githubLoginPath, localWriter } from "@/lib/admin/writer"
import { DraftList, DraftListSkeleton, OpenWriter } from "./WriterWorkspace"
import { SettingsSkeleton } from "./SettingsLayout"
import { WriterSkeleton } from "./WriterSkeleton"

const BlogSettings = lazy(() => import("./BlogSettings").then(m => ({ default: m.BlogSettings })))

function OwnerArea({ write = false }: { write?: boolean }) {
  const { isAdmin, status } = useAdminAuth()
  const [params] = useHydratedSearchParams()
  const settings = !write && params.get("view") === "settings"
  const edit = params.get("edit")
  const loginPath = write && edit ? githubLoginPath + "?edit=" + encodeURIComponent(edit)
    : write ? githubLoginPath + "?write=1" : githubLoginPath
  useMetaTags({ title: write ? "글쓰기" : settings ? "블로그 설정" : "내 글", noindex: true })

  if (!localWriter && status === "checking") {
    if (write) return <WriterSkeleton editing={edit !== null} />
    if (settings) return <PageContainer className="@container">
      <Skeleton className="mb-5 h-6 w-28" />
      <SettingsSkeleton />
    </PageContainer>
    return <DraftListSkeleton />
  }

  if (localWriter || isAdmin) {
    if (write) return <Suspense fallback={<WriterSkeleton editing={edit !== null} />}><OpenWriter /></Suspense>
    if (settings) return <PageContainer className="@container">
      <AppLink className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" to="/admin/">
        <ArrowLeft className="size-4" />내 글로 돌아가기
      </AppLink>
      <Suspense fallback={<SettingsSkeleton />}><BlogSettings /></Suspense>
    </PageContainer>
    return <DraftList />
  }

  return <div className="mx-auto max-w-md space-y-5 py-12">
    <h1 className="flex items-center gap-2 text-2xl font-bold"><ShieldCheck />관리자 로그인</h1>
    <p className="text-sm text-muted-foreground">블로그 소유자만 글을 작성하고 발행할 수 있습니다.</p>
    {params.has("error") && <p role="alert" className="text-sm text-destructive">
      {params.get("error") === "owner" ? "이 GitHub 계정은 블로그 소유자가 아닙니다." : "GitHub 인증에 실패했습니다. 다시 로그인해 주세요."}
    </p>}
    {githubCliWriter ? <p>이 Mac에서 GitHub CLI에 로그인한 다음 <code>~/.local/share/devy-github-writer/login.txt</code>에 있는 일회용 주소를 열어 주세요.</p>
      : status === "unavailable" ? <p role="alert">로그인 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
      : <Button disabled={status !== "anonymous"} onClick={() => window.location.assign(loginPath)}>
        GitHub로 로그인
      </Button>}
  </div>
}

export function AdminPage() {
  return <OwnerArea />
}

export function NewPostPage() {
  return <OwnerArea write />
}
