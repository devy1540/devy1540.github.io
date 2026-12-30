import type { Meta, StoryObj } from "@storybook/react-vite"
import { PostList } from "@/components/PostList"
import type { PostMeta } from "@/types/post"

const posts: PostMeta[] = [
  {
    slug: "sample-layout", language: "ko", availableLanguages: ["ko"], date: "2026-12-23", updated: "",
    title: "본문과 목차가 함께 들어가는 화면 너비 구하기",
    description: "긴 글을 읽을 때 시선이 자주 끊기는 문제를 줄였습니다.", tags: ["CSS", "Layout"],
  },
  {
    slug: "sample-theme", language: "ko", availableLanguages: ["ko"], date: "2026-12-18", updated: "",
    title: "다크 모드에서도 코드가 잘 보이도록",
    description: "Shiki와 테마 변수를 연결하고 전환할 때의 깜빡임을 줄인 과정입니다.", tags: ["React", "Shiki"],
  },
]

const meta = {
  title: "Patterns/PostList",
  component: PostList,
  argTypes: { viewMode: { control: "radio", options: ["list", "grid"] }, posts: { control: false } },
  args: { posts, viewMode: "list" },
} satisfies Meta<typeof PostList>
export default meta
export const List: StoryObj<typeof meta> = {}
export const Grid: StoryObj<typeof meta> = { args: { viewMode: "grid" } }
export const Empty: StoryObj<typeof meta> = { args: { posts: [], emptyMessage: "검색 조건에 맞는 글이 없어요." } }
