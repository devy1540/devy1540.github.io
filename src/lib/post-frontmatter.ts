export function parseFrontmatter(raw: string): {
  data: Record<string, unknown>
  content: string
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
  if (!match) return { data: {}, content: raw }

  const frontmatter = match[1]!
  const content = match[2]!
  const data: Record<string, unknown> = {}

  for (const line of frontmatter.split("\n")) {
    const colonIdx = line.indexOf(":")
    if (colonIdx === -1) continue

    const key = line.slice(0, colonIdx).trim()
    let value: unknown = line.slice(colonIdx + 1).trim()

    // Remove surrounding quotes
    if (
      typeof value === "string" &&
      value.startsWith('"') &&
      value.endsWith('"')
    ) {
      const quoted = value
      try {
        value = JSON.parse(quoted)
      } catch {
        value = quoted.slice(1, -1)
      }
    } else if (typeof value === "string" && value.startsWith("[")) {
      const array = value
      try {
        value = JSON.parse(array)
      } catch {
        try { value = JSON.parse(array.replace(/'/g, '"')) } catch { value = array }
      }
    }

    data[key] = value
  }

  return { data, content }
}
