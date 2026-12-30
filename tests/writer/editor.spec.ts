import { randomUUID } from "node:crypto"
import { existsSync } from "node:fs"
import { expect, test } from "@playwright/test"

test("본인만 초안을 저장하고 블로그에 로컬 발행할 수 있다", async ({ page, request, baseURL }) => {
  await page.route("**/*", route => new URL(route.request().url()).origin === baseURL
    ? route.continue()
    : route.abort())
  const login = `/__writer/login/${process.env.PW_WRITER_LOGIN}`
  expect((await request.get("/__writer/drafts")).status()).toBe(401)
  const unauthorized = { data: {}, headers: { Origin: baseURL! } }
  expect((await request.post("/__writer/save", unauthorized)).status()).toBe(401)
  expect((await request.post("/__writer/publish", unauthorized)).status()).toBe(401)
  await page.goto(login)
  await expect(page).toHaveURL(/\/admin\/write\/?(\?|$)/)
  await request.get(login)
  expect((await request.get("/__writer/drafts")).status()).toBe(401)

  const title = '비공개 "글쓰기" 테스트'
  const body = page.getByRole("textbox", { name: "글 본문" })
  await page.getByLabel("글 제목").fill(title)
  await page.getByRole("button", { name: "태그 추가" }).click()
  await page.getByLabel("태그 입력").fill("writer's test")
  await page.getByLabel("태그 입력").press("Enter")
  await body.click()
  await page.getByRole("button", { name: "굵게" }).click()
  await page.keyboard.insertText("강조한 문장")
  await page.keyboard.press("Enter")
  await page.keyboard.insertText("다음 줄")
  await page.keyboard.press("Enter")
  await page.keyboard.press("Enter")
  await page.keyboard.insertText("새 문단")

  const lines = await body.evaluate(editor => {
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT)
    const result = []
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      const style = getComputedStyle(node.parentElement!)
      result.push({ top: range.getBoundingClientRect().top, weight: Number(style.fontWeight) })
    }
    return { result, lineHeight: parseFloat(getComputedStyle(editor).lineHeight) }
  })
  expect(lines.result).toHaveLength(3)
  const [first, second, third] = lines.result
  expect(first!.weight).toBeGreaterThan(second!.weight)
  expect(Math.abs(second!.top - first!.top - lines.lineHeight)).toBeLessThan(2)
  expect(third!.top - second!.top).toBeGreaterThan(lines.lineHeight)

  await page.getByRole("button", { name: "임시 저장" }).click()
  await expect(page.getByText("저장됨", { exact: true }).first()).toBeVisible()
  await page.reload()
  await expect(page.getByLabel("글 제목")).toHaveValue(title)
  await expect(body).toContainText("새 문단")
  await page.getByRole("button", { name: "미리보기" }).click()
  await expect(page.locator("article strong")).toHaveText("강조한 문장")

  const slug = `writer-${randomUUID()}`
  await page.getByRole("button", { name: "로컬 발행" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("글 주소").fill(slug)
  await dialog.getByLabel("요약").fill("로컬 발행 확인")
  await dialog.getByRole("button", { name: "로컬에 발행" }).click()
  await expect(page).toHaveURL(`/posts/${slug}/`)
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible()
  await expect(page.locator("article")).toContainText("writer's test")
  await expect(page.locator("article")).toContainText("다음 줄")
  expect(existsSync(`content/posts/ko/${slug}.md`)).toBe(false)
  expect((await request.get("/__writer/posts")).status()).toBe(401)

  await page.getByRole("link", { name: "수정하기" }).click()
  await expect(page.getByLabel("글 제목")).toHaveValue(title)
  const draftUrl = page.url()
  const other = await page.context().newPage()
  await other.route("**/*", route => new URL(route.request().url()).origin === baseURL
    ? route.continue()
    : route.abort())
  await other.goto(draftUrl)
  await expect(other.getByLabel("글 제목")).toHaveValue(title)
  await page.getByLabel("글 제목").fill("수정한 초안")
  await expect(page.getByText("저장됨", { exact: true }).first()).toBeVisible()
  await other.getByLabel("글 제목").fill("두 번째 탭의 초안")
  await other.getByRole("button", { name: "임시 저장" }).click()
  await expect(other.getByRole("alert")).toContainText("다른 탭")
  await other.getByRole("button", { name: "사본으로 저장" }).click()
  await expect(other).not.toHaveURL(draftUrl)
  await expect(other.getByLabel("글 제목")).toHaveValue("두 번째 탭의 초안")
  await other.close()
  await page.reload()
  await expect(page.getByLabel("글 제목")).toHaveValue("수정한 초안")
  await page.getByRole("link", { name: "목록으로" }).click()
  await page.getByRole("link", { name: "발행본 보기" }).click()
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible()

  await page.setViewportSize({ width: 375, height: 740 })
  await page.goto("/admin/write/")
  await page.getByLabel("글 제목").fill("새 글")
  await page.getByRole("button", { name: "마크다운 편집 전환" }).click()
  const source = page.getByLabel("마크다운 원문")
  const markdown = "## 새 소제목\n\n|이름|결과|\n|---|---|\n|표|유지|"
  await source.fill(markdown)
  await page.getByRole("button", { name: "마크다운 편집 전환" }).click()
  await expect(source).toHaveValue(markdown)
  await page.getByRole("button", { name: "미리보기" }).click()
  await expect(page.getByRole("table")).toContainText("유지")
  await expect(page.getByRole("button", { name: "목차" })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole("button", { name: "로컬 발행" }).click()
  await dialog.getByLabel("글 주소").fill(slug)
  await dialog.getByRole("button", { name: "로컬에 발행" }).click()
  await expect(dialog.getByRole("alert")).toContainText("이미 사용 중")
})
