import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      data-slot="skeleton"
      className={cn("block rounded-md bg-accent animate-pulse motion-reduce:animate-none", className)}
      {...props}
    />
  )
}

function SkeletonGroup({ label, ...props }: React.ComponentProps<"div"> & { label: string }) {
  return <div role="status" aria-label={label} data-slot="skeleton-group" {...props} />
}

function SkeletonLines({ count = 3 }: { count?: number }) {
  return <div className="space-y-3">
    {Array.from({ length: count }, (_, i) => <Skeleton key={i} className="h-4 w-full last:w-2/3" />)}
  </div>
}

function SkeletonRows({ count, detail = false, className }: { count: number; detail?: boolean; className?: string }) {
  return <div className={cn("space-y-2", className)} aria-hidden="true">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex items-center gap-3 px-2 py-1.5">
        <Skeleton className="size-4 shrink-0" />
        <div className="flex-1 space-y-1">
          <Skeleton className={i % 2 ? "h-5 w-2/3" : "h-5 w-5/6"} />
          {detail && <Skeleton className="h-4 w-1/2" />}
        </div>
        <Skeleton className="h-3 w-10" />
      </div>
    ))}
  </div>
}

export { Skeleton, SkeletonGroup, SkeletonLines, SkeletonRows }
