import { Badge } from "@/components/ui/badge"

interface CollectionHeaderProps {
  title: string
  summary: string
  selection?: string
}

export function CollectionHeader({ title, summary, selection }: CollectionHeaderProps) {
  return (
    <div className="mb-8 flex flex-col flex-wrap gap-4 @min-[32rem]/taxonomy:flex-row @min-[32rem]/taxonomy:items-end @min-[32rem]/taxonomy:justify-between">
      <div>
        <h1 className="dds-page-title">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{summary}</p>
      </div>
      {selection && (
        <Badge variant="outline" className="max-w-full whitespace-normal break-words rounded-full px-3 py-1 text-sm">
          {selection}
        </Badge>
      )}
    </div>
  )
}
