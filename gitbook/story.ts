import { corePath, coreStories } from "../src/circular-geometric/catalog.ts"

// 두 배포 경로는 코드에서 정한다. 문서에는 스토리 ID만 허용한다.
export function storyPath(value: unknown): string | null {
  const id = typeof value === "string" ? value.trim() : ""
  const core = Object.values(coreStories).includes(id)
  if (!core && !/^(foundations|components|patterns)-[a-z0-9-]+--[a-z0-9-]+$/.test(id)) return null
  const panel = core || id.startsWith("foundations-") || id.startsWith("components-card--") ? "0" : "bottom"
  return (core ? corePath : "/storybook/") + "?path=/story/" + id + "&singleStory=true&shortcuts=false&panel=" + panel
}
