import type { Meta } from "@storybook/react-vite"
import { PageContainer } from "@/components/PageContainer"
import { PlainCodeBlock } from "@/components/CodeBlockFrame"

export default {
  title: "Foundations/Design",
} satisfies Meta

const colors = [
  ["primary", "주요 행동"], ["primary-foreground", "주요 행동의 글자"],
  ["background", "페이지 배경"], ["foreground", "본문"],
  ["muted", "보조 배경"], ["muted-foreground", "날짜와 조회수"],
  ["card", "카드 표면"], ["border", "경계선"],
  ["accent", "항목 강조"], ["ring", "키보드 포커스"],
  ["destructive", "삭제와 오류"], ["sidebar-accent", "메뉴 선택"],
]

export function Color() {
  return (
    <div className="space-y-6">
      <div>
        <p className="dds-section-label">Devy Design System</p>
        <h1 className="dds-page-title mt-2">색상</h1>
      </div>
      <div className="rounded-xl bg-primary p-6 text-primary-foreground">
        <div className="text-xl font-semibold">글 목록 보기 →</div>
        <code className="text-xs">primary / primary-foreground</code>
      </div>
      <ul className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {colors.map(([token, label]) => (
          <li key={token} className="flex items-center gap-3">
            <span className="size-11 shrink-0 rounded-lg border" style={{ background: 'var(--' + token + ')' }} />
            <div>
              <code className="text-xs">--{token}</code>
              <p className="text-sm text-muted-foreground">{label}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Typography() {
  return (
    <PageContainer variant="article" className="space-y-6">
      <h1 className="dds-page-title">개발과 운영 기록</h1>
      <section className="space-y-2">
        <h2 className="dds-section-label">최근 글 · Recent posts</h2>
        <h3 className="text-lg font-medium">화면 너비에 맞춰 글의 목차 배치하기</h3>
        <p className="text-sm text-muted-foreground">2026.12.23 · 4분</p>
      </section>
      <div className="prose prose-neutral dark:prose-invert max-w-none">
        <p>좁은 화면에서는 목차를 접고 본문에 더 많은 공간을 줍니다. 문단 안의 <code>max-width</code>는 짧은 코드에 사용합니다.</p>
        <PlainCodeBlock><code className="language-css">{".post-page-layout { max-width: 72rem; }"}</code></PlainCodeBlock>
      </div>
    </PageContainer>
  )
}

export function Spacing() {
  return (
    <div className="space-y-6">
      <h1 className="dds-page-title">간격과 모서리</h1>
      {["gap-2", "gap-3", "gap-4", "gap-6", "gap-8"].map(gap => (
        <div className="flex items-center gap-6" key={gap}>
          <code className="text-sm">{gap}</code>
          <div className={"flex " + gap}><span className="size-8 rounded bg-primary" /><span className="size-8 rounded bg-primary" /></div>
        </div>
      ))}
      <div className="flex flex-wrap gap-4">
        {["rounded-sm", "rounded-md", "rounded-lg", "rounded-xl"].map(radius => (
          <code key={radius} className={"border bg-secondary p-4 text-xs " + radius}>{radius}</code>
        ))}
      </div>
    </div>
  )
}
