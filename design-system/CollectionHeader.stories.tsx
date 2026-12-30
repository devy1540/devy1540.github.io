import type { Meta, StoryObj } from "@storybook/react-vite"
import { CollectionHeader } from "@/components/CollectionHeader"
import { PageContainer } from "@/components/PageContainer"

const meta = {
  title: "Patterns/CollectionHeader",
  component: CollectionHeader,
  decorators: [Story => <PageContainer variant="wide" className="@container/taxonomy"><Story /></PageContainer>],
  args: { title: "태그", summary: "전체 글 12개 · 태그 8개", selection: "선택한 태그 · React" },
} satisfies Meta<typeof CollectionHeader>
export default meta
export const Tags: StoryObj<typeof meta> = {}
export const Series: StoryObj<typeof meta> = {
  args: { title: "시리즈", summary: "전체 글 12개 · 시리즈 3개", selection: "블로그의 화면 전환과 접근성을 함께 개선한 기록" },
}
