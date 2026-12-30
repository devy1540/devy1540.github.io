import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync, readdirSync } from "node:fs"
import { parseFrontmatter } from "../src/lib/post-frontmatter.ts"
import { importArticle, renderPost } from "../scripts/writer-data.ts"

for (const language of ["ko", "en"]) {
  test(`${language} 글을 변경 없이 불러와도 원본 파일과 일치하며 수정 시 다른 메타데이터는 유지한다`, () => {
    const folder = new URL(`../content/posts/${language}/`, import.meta.url)
    for (const file of readdirSync(folder).filter(f => f.endsWith(".md"))) {
      const raw = readFileSync(new URL(file, folder), "utf8")
      const { data } = parseFrontmatter(raw)
      const ref = { language, slug: file.slice(0, -3) }
      if (data.draft === "true" || data.publishDate > new Date().toISOString().slice(0, 10)) {
        assert.throws(() => importArticle(ref, raw, "initial"), /공개된 글/)
        continue
      }
      const draft = importArticle(ref, raw, "initial")
      assert.equal(renderPost(draft, false, data.updated), raw, file)
      const edited = { ...draft, markdown: draft.markdown + "\n\n수정", title: '제목 "테스트"', tags: ["새 태그"] }
      const result = parseFrontmatter(renderPost(edited, false, "2030-01-01"))
      assert.deepEqual(result.data, { ...data, title: edited.title, updated: "2030-01-01", tags: edited.tags }, file)
      assert.equal(result.content.trim(), edited.markdown.trim())
    }
  })
}
