import settings from "../../content/settings.json" with { type: "json" }
import { expect, test, type Page } from "@playwright/test"

async function delayDrafts(page: Page, drafts: { id: string; title: string; date: string }[] = []) {
  await page.route("**/__writer/session", route => route.fulfill({ json: { authenticated: true } }))
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  await page.route("**/__writer/drafts", async route => {
    await pending
    await route.fulfill({ json: drafts })
  })
  return release
}

test("관리자 진입 시 본문 테두리 없이 키보드 포커스를 이어간다", async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: "devy_signed_in", value: "1", url: baseURL! }])
  const releaseDrafts = await delayDrafts(page)
  await page.goto("/")
  await page.getByRole("group", { name: "관리자" }).getByRole("link", { name: "내 글" }).press("Enter")
  const loading = page.getByRole("status", { name: "초안을 불러오는 중" })
  await expect(loading).toBeVisible()
  await expect(loading).toHaveText("")
  const main = page.getByRole("main")
  await expect(main.getByRole("link", { name: "새 글 쓰기" })).toBeVisible()
  const search = page.getByLabel("기존 글 검색")
  await expect(search).toBeVisible()
  const searchTop = await search.evaluate(el => el.getBoundingClientRect().top)
  await expect(main).toBeFocused()
  await expect(main).toHaveCSS("outline-style", "none")
  await page.keyboard.press("Tab")
  const logout = page.getByRole("button", { name: "로그아웃" })
  await expect(logout).toBeFocused()
  await expect(logout).not.toHaveCSS("box-shadow", "none")
  releaseDrafts()
  await expect(page.getByText("아직 저장한 글이 없습니다.")).toBeVisible()
  await expect(loading).toHaveCount(0)
  expect(await search.evaluate(el => el.getBoundingClientRect().top)).toBe(searchTop)
  await page.keyboard.press("Tab")
  await expect(main.getByRole("link", { name: "새 글 쓰기" })).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(main.getByRole("link", { name: "블로그 설정" })).toBeFocused()
})

test("모바일 초안 스켈레톤은 모션 감소를 따르고 목록이 도착해도 검색을 유지한다", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  const releaseDrafts = await delayDrafts(page, [{ id: "first", title: "저장한 테스트 글", date: "2026-12-30" }])
  await page.goto("/admin/")
  const loading = page.getByRole("status", { name: "초안을 불러오는 중" })
  await expect(loading.locator('[data-slot="skeleton"]').first()).toHaveCSS("animation-name", "none")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const search = page.getByLabel("기존 글 검색")
  await search.fill("Spring")
  const searchTop = await search.evaluate(el => el.getBoundingClientRect().top)
  releaseDrafts()
  await expect(page.getByRole("link", { name: /저장한 테스트 글/ })).toBeVisible()
  await expect(loading).toHaveCount(0)
  await expect(search).toHaveValue("Spring")
  await expect(search).toBeFocused()
  expect(await search.evaluate(el => el.getBoundingClientRect().top)).toBe(searchTop)
})

test("새 글은 초안을 기다리는 동안 편집기 위치에 스켈레톤을 표시한다", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  const release = await delayDrafts(page)
  await page.goto("/admin/write/")
  await expect(page).toHaveURL(/write\/?\?id=/)
  const loading = page.getByRole("status", { name: "글 편집기 불러오는 중" })
  const placeholder = loading.locator('[data-slot="skeleton"]').first()
  await expect(placeholder).toBeVisible()
  await expect(placeholder).toHaveCSS("animation-name", "none")
  await expect(loading).toHaveText("")
  await expect(page.getByLabel("글 제목")).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  const top = await loading.evaluate(el => el.getBoundingClientRect().top)
  release()
  await expect(page.getByLabel("글 제목")).toBeEditable()
  await expect(loading).toHaveCount(0)
  expect(await page.locator(".post-page-layout").evaluate(el => el.getBoundingClientRect().top)).toBe(top)
})

test("관리자는 GitHub 연결 후에만 초안을 열고 공개를 확인한 뒤 발행한다", async ({ page, baseURL }) => {
  let signedIn = false
  let revision = 0
  let updates = 0
  const calls: string[] = []
  await page.route("**/*", route => {
    const url = new URL(route.request().url())
    if (url.origin !== baseURL) return route.abort()
    if (!url.pathname.startsWith("/__writer/")) return route.continue()
    const path = url.pathname.split("/").pop()!
    calls.push(path)
    if (path === "session") return route.fulfill({ json: { authenticated: signedIn } })
    if (!signedIn) return route.fulfill({ status: 401, json: { error: "로그인이 필요합니다." } })
    if (path === "drafts") return route.fulfill({ json: [] })
    if (path === "save") return route.fulfill({ json: ++revision })
    if (path === "publish") {
      updates++
      return route.fulfill({ json: {
        url: "https://github.com/devy1540/devy1540.github.io/pull/1", slug: "test",
        merged: false, autoMerge: true, sha: "example",
      } })
    }
    return route.abort()
  })
  await page.goto("/admin/write/")
  await expect(page.getByRole("button", { name: "GitHub로 로그인" })).toBeEnabled()
  await expect(page.getByLabel("글 제목")).toHaveCount(0)
  expect(calls).not.toContain("drafts")
  signedIn = true
  await page.reload()
  await page.getByLabel("글 제목").fill("미리보기")
  await page.getByLabel("글 본문").fill("공개 전까지는 초안입니다.")
  await page.getByRole("button", { name: "발행하기" }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toContainText("GitHub에 즉시 공개")
  await dialog.getByLabel("글 주소").fill("test")
  expect(updates).toBe(0)
  await dialog.getByRole("button", { name: "GitHub에 공개" }).click()
  await expect(dialog.getByRole("link", { name: "GitHub에서 공개 PR 보기" })).toBeVisible()
  expect(updates).toBe(1)
  expect(calls.indexOf("save")).toBeLessThan(calls.indexOf("publish"))
})

test("기존 글 수정은 소유자에게만 표시되고 같은 주소로 다시 발행한다", async ({ page, baseURL }) => {
  const slug = "spring-ai-guide-01-setup"
  const path = `/posts/${slug}/`
  let revision = 1
  let published: Record<string, unknown> | undefined
  let releaseEdit!: () => void
  const pendingEdit = new Promise<void>(resolve => { releaseEdit = resolve })
  const original = {
    id: "32737d2a-98fd-42d7-8726-c1aadbe63dfa", date: "2026-03-17",
    slug, title: "원문 제목", tags: ["AI"], description: "원문 요약", markdown: "원문입니다.",
    source: { language: "ko", slug, series: "Spring AI 적용 가이드", seriesOrder: 1 },
  }
  await page.route("**/*", async route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== baseURL) return route.abort()
    if (!url.pathname.startsWith("/__writer/")) return route.continue()
    if (url.pathname === "/__writer/session") return route.fulfill({ json: { authenticated: (await req.headerValue("cookie"))?.includes("devy_signed_in=1") } })
    if (url.pathname === "/__writer/edit") {
      expect(req.postDataJSON()).toEqual({ language: "ko", slug })
      await pendingEdit
      return route.fulfill({ json: { ...original, revision } })
    }
    if (url.pathname === "/__writer/save") return route.fulfill({ json: ++revision })
    if (url.pathname === "/__writer/publish") {
      published = req.postDataJSON()
      return route.fulfill({ json: { slug, url: "https://github.com/devy1540/devy1540.github.io/pull/1", autoMerge: true } })
    }
    return route.abort()
  })
  await page.goto(path)
  await expect(page.getByRole("button", { name: "글 검색", exact: true })).toBeEnabled()
  const edit = page.getByRole("link", { name: "수정하기" })
  await expect(edit).toHaveCount(0)
  await expect(page.getByRole("button", { name: /^공개 글 삭제/ })).toHaveCount(0)
  await page.context().addCookies([{ name: "devy_signed_in", value: "1", url: baseURL! }])
  await page.reload()
  await edit.click()
  const loading = page.getByRole("status", { name: "글 편집기 불러오는 중" })
  await expect(loading.locator('[data-slot="skeleton"]').first()).toBeVisible()
  await expect(loading).toHaveText("")
  await expect(page.getByRole("button", { name: "다시 발행" })).toHaveCount(0)
  releaseEdit()
  await expect(page.getByLabel("글 제목")).toHaveValue(original.title)
  await expect(loading).toHaveCount(0)
  await page.getByLabel("글 제목").fill("수정한 제목")
  await page.getByRole("button", { name: "다시 발행" }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByLabel("글 주소")).not.toBeEditable()
  await expect(dialog.getByLabel("요약")).toHaveValue(original.description)
  expect(published).toBeUndefined()
  await dialog.getByRole("button", { name: "GitHub에 공개" }).click()
  await expect(dialog.getByRole("link", { name: "GitHub에서 공개 PR 보기" })).toBeVisible()
  expect(published).toMatchObject({ ...original, title: "수정한 제목" })
})

test("공개 글 삭제는 확인 문구를 입력한 후에만 해당 언어와 원본 버전의 PR을 요청한다", async ({ page, baseURL }) => {
  const target = { language: "ko", slug: "spring-ai-guide-01-setup" }
  const sha = "a".repeat(40)
  const requests: unknown[] = []
  await page.route("**/*", route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== baseURL) return route.abort()
    if (!url.pathname.startsWith("/__writer/")) return route.continue()
    switch (url.pathname) {
      case "/__writer/session": return route.fulfill({ json: { authenticated: true } })
      case "/__writer/drafts": return route.fulfill({ json: [] })
      case "/__writer/delete-preview":
        expect(req.postDataJSON()).toEqual(target)
        return route.fulfill({ json: { ...target, sha, title: "현재 GitHub 제목" } })
      case "/__writer/delete-post":
        requests.push(req.postDataJSON())
        return route.fulfill({ json: { url: "https://github.com/devy1540/devy1540.github.io/pull/1", autoMerge: true, merged: false } })
      default: return route.abort()
    }
  })
  await page.goto("/admin/")
  await page.getByLabel("기존 글 검색").fill(target.slug)
  const trigger = page.getByRole("button", { name: /^공개 글 삭제 · KO / })
  await trigger.click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toContainText("현재 GitHub 제목")
  await expect(dialog).toContainText("/posts/spring-ai-guide-01-setup/")
  const remove = dialog.getByRole("button", { name: "공개 글 삭제 요청" })
  await expect(remove).toBeDisabled()
  await dialog.getByLabel("삭제 확인 문구").fill("삭제")
  await dialog.getByRole("button", { name: "취소" }).click()
  await trigger.click()
  await expect(dialog.getByLabel("삭제 확인 문구")).toHaveValue("")
  await expect(remove).toBeDisabled()
  expect(requests).toHaveLength(0)
  await dialog.getByLabel("삭제 확인 문구").fill("삭제")
  await remove.click()
  await expect(dialog.getByRole("link", { name: "삭제 PR 보기" })).toBeVisible()
  expect(requests).toEqual([{ ...target, sha, confirmation: "삭제" }])
})

test("설정은 소유자에게만 보이고 최종 확인 후 두 언어를 한 번에 공개한다", async ({ page, baseURL }) => {
  let signedIn = false
  const requests: unknown[] = []
  let reads = 0
  await page.route("**/*", route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== baseURL) return route.abort()
    if (!url.pathname.startsWith("/__writer/")) return route.continue()
    if (url.pathname === "/__writer/session") return route.fulfill({ json: { authenticated: signedIn } })
    if (url.pathname !== "/__writer/settings") return route.abort()
    if (req.method() === "GET") {
      reads++
      return route.fulfill({ json: { version: "current", settings } })
    }
    requests.push(req.postDataJSON())
    return route.fulfill({ json: { url: "https://github.com/devy1540/devy1540.github.io/pull/1", autoMerge: true } })
  })
  await page.goto("/admin/?view=settings")
  await expect(page.getByRole("button", { name: "GitHub로 로그인" })).toBeEnabled()
  expect(reads).toBe(0)
  signedIn = true
  await page.reload()
  await expect(page.getByLabel("블로그 이름")).toHaveValue(settings.name)
  await page.getByLabel("슬로건").fill("바꿀 문구")
  await page.getByRole("button", { name: "변경 취소" }).click()
  await expect(page.getByLabel("슬로건")).toHaveValue(settings.ko.slogan)
  await page.getByLabel("슬로건").fill("한국어 슬로건")
  await page.getByRole("button", { name: "English" }).click()
  await page.getByLabel("슬로건").fill("English slogan")
  await page.getByRole("button", { name: "변경사항 저장" }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toContainText("GitHub에 즉시 공개")
  expect(requests).toHaveLength(0)
  await dialog.getByRole("button", { name: "GitHub에 공개" }).click()
  await expect(page.getByRole("link", { name: "GitHub에서 공개 PR 보기" })).toBeVisible()
  expect(requests).toEqual([{ version: "current", settings: {
    ...settings, ko: { ...settings.ko, slogan: "한국어 슬로건" }, en: { ...settings.en, slogan: "English slogan" },
  } }])
})
