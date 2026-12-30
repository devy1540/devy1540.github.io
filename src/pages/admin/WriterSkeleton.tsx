import { PageContainer } from "@/components/PageContainer"
import { Skeleton } from "@/components/ui/skeleton"

export function WriterSkeleton({ editing = false }: { editing?: boolean }) {
  return (
    <div role="status" aria-label="글 편집기 불러오는 중" className="post-page-layout">
      <PageContainer variant="article" aria-hidden="true"
        className="post-article-centered min-w-0 motion-reduce:[&_[data-slot=skeleton]]:animate-none">
        <div className="mb-6 flex h-8 items-center gap-2 pointer-coarse:h-11">
          <Skeleton className="mr-auto h-4 w-20" />
          <Skeleton className="h-4 w-14" />
          <Skeleton className="h-8 w-16 sm:w-24" />
          <Skeleton className="h-8 w-16 sm:w-20" />
        </div>
        {editing && <div className="mb-3 flex items-center gap-2">
          <Skeleton className="h-[22px] w-20 rounded-full" />
          <Skeleton className="h-4 w-1/3" />
        </div>}
        <Skeleton className={editing ? "mb-3 h-9 w-4/5" : "mb-3 h-9 w-2/3 max-w-60"} />
        <div className="flex h-5 items-center gap-3">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className={editing ? "mt-3 h-[22px] w-24 rounded-full" : "mt-3 h-4 w-16"} />
        <div className="mt-[11px] mb-4 flex flex-wrap items-center gap-0.5 border-y py-[5px] sm:gap-2">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="grid size-8 place-items-center pointer-coarse:size-11">
              <Skeleton className="size-4 rounded-sm" />
            </div>
          ))}
          <div className="ml-auto grid size-8 place-items-center pointer-coarse:size-11 sm:w-24">
            <Skeleton className="h-4 w-6 sm:w-20" />
          </div>
        </div>
        <div className="space-y-3">
          <Skeleton className={editing ? "h-4 w-full" : "h-4 w-36"} />
          {editing && <>
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-2/3" />
          </>}
        </div>
      </PageContainer>
      <div className="post-toc-layer" aria-hidden="true" />
    </div>
  )
}
