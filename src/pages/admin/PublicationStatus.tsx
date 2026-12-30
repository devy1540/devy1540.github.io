import { ExternalLink } from "lucide-react"
import type { Publication } from "@/types/writer"

export function PublicationStatus({ publication }: { publication: Publication }) {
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
