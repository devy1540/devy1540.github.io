import type { ReactNode } from "react"
import { Skeleton, SkeletonGroup, SkeletonLines } from "@/components/ui/skeleton"

export function SettingsHeader({ children }: { children: ReactNode }) {
  return <>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-2xl font-bold tracking-tight">블로그 설정</h1>
      {children}
    </div>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">블로그 이름과 이미지는 두 언어에 공통으로 적용됩니다. 다른 문구는 언어별로 수정해 주세요.</p>
  </>
}

export function SettingsSkeleton() {
  return <>
    <SettingsHeader><Skeleton className="h-10 w-36" /></SettingsHeader>
    <SkeletonGroup label="설정을 불러오는 중">
      <div className="mt-6 mb-7 flex h-[46px] items-center gap-6 border-b">
        <Skeleton className="h-4 w-14" />
        <Skeleton className="h-4 w-8" />
        <Skeleton className="h-4 w-14" />
      </div>
      <div className="grid gap-8 @min-[740px]:grid-cols-2 @min-[900px]:gap-14">
        <div className="space-y-5">
          {["name", "slogan", "intro"].map(field => (
            <div key={field} className="space-y-2">
              <Skeleton className="h-5 w-20" />
              <Skeleton className={field === "intro" ? "h-28" : "h-9"} />
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <Skeleton className="h-6 w-32" />
          <div className="rounded-xl border">
            <div className="border-b px-5 py-3"><Skeleton className="h-6 w-28" /></div>
            <div className="space-y-3 px-5 py-8">
              <Skeleton className="h-8 w-2/3" />
              <SkeletonLines count={2} />
              <div className="pt-2"><Skeleton className="h-8 w-32" /></div>
            </div>
          </div>
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <div className="mt-8 flex justify-end gap-2 border-t pt-5">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-28" />
      </div>
    </SkeletonGroup>
  </>
}
