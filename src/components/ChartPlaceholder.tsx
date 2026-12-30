import { Button } from "@/components/ui/button"
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton"
import { useT } from "@/i18n"

interface ChartPlaceholderProps {
  error: boolean
  retry: () => void
  variant: "daily" | "distribution" | "monthly"
}

export function ChartPlaceholder({ error, retry, variant }: ChartPlaceholderProps) {
  const t = useT()
  if (error) return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border p-4">
      <p role="alert" className="text-sm text-muted-foreground">{t.common.chartLoadError}</p>
      <Button variant="outline" size="sm" onClick={retry}>{t.common.retry}</Button>
    </div>
  )

  if (variant === "daily") return (
    <SkeletonGroup label={t.common.chartLoading} className="rounded-lg border bg-card p-4">
      <div className="mb-4 flex gap-6">
        <div><Skeleton className="mb-2 h-3 w-16" /><Skeleton className="h-8 w-20" /></div>
        <div><Skeleton className="mb-2 h-3 w-12" /><Skeleton className="h-8 w-16" /></div>
      </div>
      <Skeleton className="h-[100px] w-full" />
    </SkeletonGroup>
  )

  return (
    <SkeletonGroup label={t.common.chartLoading}>
      {variant === "distribution"
        ? <Skeleton className="mx-auto aspect-square max-h-[300px] rounded-full border-[38px] border-accent bg-transparent" />
        : <Skeleton className="h-[200px] w-full" />}
    </SkeletonGroup>
  )
}
