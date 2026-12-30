// Markdown에서 임의의 URL이나 추가 쿼리 파라미터를 전달하지 않는다.
export function storyPath(value: unknown): string | null {
  const id = typeof value === "string" ? value.trim() : ""
  if (!/^(foundations|components|patterns)-[a-z0-9-]+--[a-z0-9-]+$/.test(id)) return null
  const panel = id.startsWith("foundations-") || id.startsWith("components-card--") ? "0" : "bottom"
  return "/storybook/?path=/story/" + id + "&singleStory=true&shortcuts=false&panel=" + panel
}
