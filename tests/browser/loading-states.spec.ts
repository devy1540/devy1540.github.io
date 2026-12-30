import { expect, test, type Page } from "@playwright/test"
import fs from "node:fs"
import settings from "../../content/settings.json" with { type: "json" }

function delay() {
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  return { pending, release }
}

test.beforeEach(async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.route("**/*", route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort())
})

async function expectLoading(page: Page, label: string) {
  const group = page.getByRole("status", { name: label }).first()
  await expect(group).toBeVisible()
  const block = group.locator('[data-slot="skeleton"]').first()
  await expect(block).toBeVisible()
  await expect(block).toHaveCSS("animation-name", "none")
  await expect(group).toHaveText("")
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test("관리자 설정은 권한 확인 후에만 요청하고 로딩 중에도 목록으로 돌아갈 수 있다", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const session = delay()
  const data = delay()
  let reads = 0
  await page.route("**/__writer/session", async route => {
    await session.pending
    await route.fulfill({ json: { authenticated: true } })
  })
  await page.route("**/__writer/settings", async route => {
    reads++
    await data.pending
    await route.fulfill({ json: { version: "current", settings } })
  })
  await page.goto("/admin/?view=settings")
  await expectLoading(page, "설정을 불러오는 중")
  expect(reads).toBe(0)
  session.release()
  await expect.poll(() => reads).toBe(1)
  await expect(page.getByRole("link", { name: "내 글로 돌아가기" })).toBeVisible()
  await expect(page.getByLabel("블로그 이름")).toHaveCount(0)
  await expectLoading(page, "설정을 불러오는 중")
  data.release()
  await expect(page.getByLabel("블로그 이름")).toHaveValue(settings.name)
  await expect(page.getByRole("status", { name: "설정을 불러오는 중" })).toHaveCount(0)
})

for (const quick of [true, false]) {
  test(`${quick ? "빠른 검색" : "글 목록"}은 본문 검색 중 기존 결과와 포커스를 유지한다`, async ({ page }) => {
    const index = delay()
    const manifest = JSON.parse(fs.readFileSync("dist/.vite/manifest.json", "utf8"))
    await page.route("**/" + manifest["virtual:post-search/ko"].file, async route => {
      await index.pending
      await route.continue()
    })
    await page.goto(quick ? "/" : "/posts/")
    if (quick) await page.getByRole("button", { name: "글 검색", exact: true }).click()
    const input = quick ? page.getByPlaceholder("글 검색...") : page.getByLabel("제목, 설명, 태그, 본문 검색")
    await input.fill("Spring")
    const results = quick ? page.getByRole("option") : page.locator("main h3")
    await expect(results.filter({ hasText: "Spring" }).first()).toBeVisible()
    await input.fill("no-hit-95371")
    await expectLoading(page, "본문까지 검색하는 중…")
    await expect(input).toBeFocused()
    index.release()
    await expect(page.getByText(quick ? "검색 결과가 없습니다." : "조건에 맞는 글이 없습니다.")).toBeVisible()
    await expect(input).toBeFocused()
  })
}

test("분석 첫 로딩에는 빈 통계를 표시하지 않고 새로고침 중에는 이전 값을 유지한다", async ({ page }) => {
  const first = delay()
  const refresh = delay()
  let calls = 0
  await page.route("https://script.google.com/**", async route => {
    const call = ++calls
    await (call === 1 ? first : refresh).pending
    await route.fulfill({ json: { totalViews: 6000 + call, pages: { "/posts/odin-ax-transformation": 95 }, daily: [] } })
  })
  await page.goto("/analytics/")
  await expectLoading(page, "차트를 불러오는 중…")
  await expect(page.getByText("데이터 없음", { exact: true })).toHaveCount(0)
  first.release()
  const total = page.getByText("6,001", { exact: true })
  await expect(total).toBeVisible()
  await page.getByRole("button", { name: "새로고침", exact: true }).click()
  await expect.poll(() => calls).toBe(2)
  await expect(total).toBeVisible()
  refresh.release()
  await expect(page.getByText("6,002", { exact: true })).toBeVisible()
})

test("홈에는 실제 조회수가 오기 전까지 숫자를 채우지 않는다", async ({ page }) => {
  const data = delay()
  await page.route("https://script.google.com/**", async route => {
    await data.pending
    await route.fulfill({ json: { totalViews: 12345, pages: { "/posts/odin-ax-transformation": 72 }, daily: [] } })
  })
  await page.goto("/")
  await expectLoading(page, "조회수를 불러오는 중…")
  const post = page.locator('main a[href="/posts/odin-ax-transformation/"]').first()
  await expect(post.locator('[data-slot="skeleton"]')).toBeVisible()
  data.release()
  await expect(page.getByText("12,345", { exact: true })).toBeVisible()
  await expect(post).toContainText("72")
  await expect(page.getByRole("status", { name: "조회수를 불러오는 중…" })).toHaveCount(0)
})

test("설정 요청 실패 시 로딩이 끝나고 오류와 돌아가기 링크가 남는다", async ({ page }) => {
  await page.route("**/__writer/session", route => route.fulfill({ json: { authenticated: true } }))
  await page.route("**/__writer/settings", route => route.fulfill({ status: 503, json: { error: "설정 응답 오류" } }))
  await page.goto("/admin/?view=settings")
  await expect(page.getByRole("alert")).toHaveText("설정 응답 오류")
  await expect(page.getByRole("status", { name: "설정을 불러오는 중" })).toHaveCount(0)
  await expect(page.getByRole("link", { name: "내 글로 돌아가기" })).toBeVisible()
})
