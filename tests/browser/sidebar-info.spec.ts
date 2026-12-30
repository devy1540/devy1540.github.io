import { test, expect } from "@playwright/test"
import settings from "../../content/settings.json" with { type: "json" }

test.beforeEach(async ({ page }) => {
  await page.route("**/*", route => {
    const url = new URL(route.request().url())
    if (url.hostname === "127.0.0.1") return route.continue()
    if (url.hostname === "script.google.com") return route.fulfill({ json: { totalViews: 8, pages: {}, daily: [] } })
    return route.abort()
  })
})

for (const scenario of [
  { path: "/", collapsed: false, collapse: "사이드바 접기", more: "블로그 정보 더보기", policy: "개인정보처리방침", destination: "/privacy/" },
  { path: "/en/", collapsed: true, collapse: "Collapse sidebar", more: "More blog information", policy: "Privacy Policy", destination: "/en/privacy/" },
]) {
  test(`information menu supports keyboard, focus return and policy navigation: ${scenario.path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(scenario.path)
    await expect(page.getByRole("button", { name: scenario.collapse, exact: true })).toBeEnabled()
    if (scenario.collapsed) {
      await page.getByRole("button", { name: scenario.collapse, exact: true }).click()
      await expect.poll(() => page.locator('[data-slot="sidebar-container"]').evaluate(el => el.getBoundingClientRect().width)).toBe(48)
    }
    const trigger = page.getByRole("button", { name: scenario.more, exact: true })
    await trigger.focus()
    await page.keyboard.press("Enter")
    const menu = page.getByRole("menu", { name: scenario.more, exact: true })
    await expect(menu).toBeVisible()
    await expect(menu).toContainText("Devy")
    const login = scenario.path === "/" ? "GitHub 로그인" : "Sign in with GitHub"
    await expect(menu.getByRole("menuitem", { name: login, exact: true })).toHaveAttribute("href", "/__writer/login")
    const policy = menu.getByRole("menuitem", { name: scenario.policy, exact: true })
    await expect(policy).toHaveAttribute("href", scenario.destination)
    await page.keyboard.press("Escape")
    await expect(menu).toBeHidden()
    await expect(trigger).toBeFocused()
    await page.keyboard.press("Enter")
    await page.keyboard.press("ArrowDown")
    await expect(policy).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(new RegExp(`${scenario.destination}$`))
    await expect(page.locator("main h1")).toHaveText(scenario.policy)
    await expect(menu).toBeHidden()
    await expect(page.getByRole("contentinfo")).toHaveCount(0)
  })
}

test("mobile information menu has a touch target, preserves the drawer on Escape and closes it on navigation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto("/")
  await page.getByRole("button", { name: "메뉴 열기", exact: true }).click()
  const drawer = page.getByRole("dialog")
  const trigger = drawer.getByRole("button", { name: "블로그 정보 더보기", exact: true })
  const box = await trigger.boundingBox()
  expect(box!.width).toBeGreaterThanOrEqual(44)
  expect(box!.height).toBeGreaterThanOrEqual(44)
  await trigger.click()
  const menu = page.getByRole("menu", { name: "블로그 정보 더보기", exact: true })
  await expect(menu).toBeVisible()
  await expect(menu).toContainText("Devy")
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  await expect(drawer).toBeVisible()
  await expect(trigger).toBeFocused()
  await trigger.click()
  await menu.getByRole("menuitem", { name: "개인정보처리방침", exact: true }).click()
  await expect(page).toHaveURL(/\/privacy\/$/)
  await expect(drawer).toBeHidden()
  await expect(menu).toBeHidden()
  await expect(page.locator("main h1")).toHaveText("개인정보처리방침")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test("로그인 표시가 있는 경우에만 첫 화면부터 관리자 메뉴 자리를 확보한다", async ({ page, baseURL }) => {
  await page.route("**/assets/*.js", route => route.abort())
  await page.goto("/")
  const skeleton = page.locator(".admin-menu-skeleton")
  await expect(skeleton).toBeHidden()
  await page.context().addCookies([{ name: "devy_signed_in", value: "1", url: baseURL! }])
  await page.reload()
  await expect(skeleton).toBeVisible()
  await expect(skeleton.locator("li")).toHaveCount(3)
  await expect(page.locator('a[href^="/admin"]')).toHaveCount(0)
})

for (const outcome of ["owner", "expired", "error"] as const) {
  test(`권한 확인이 끝나면 관리자 스켈레톤을 교체하거나 제거한다 (${outcome})`, async ({ page, baseURL }) => {
    await page.context().addCookies([{ name: "devy_signed_in", value: "1", url: baseURL! }])
    await page.emulateMedia({ reducedMotion: "reduce" })
    let release!: () => void
    const pending = new Promise<void>(resolve => { release = resolve })
    await page.route("**/__writer/session", async route => {
      await pending
      await route.fulfill({ status: outcome === "error" ? 503 : 200, json: { authenticated: outcome === "owner" } })
    })
    await page.goto("/")
    await expect(page.getByRole("button", { name: "사이드바 접기" })).toBeEnabled()
    const skeleton = page.locator(".admin-menu-skeleton")
    const admin = page.getByRole("group", { name: "관리자" })
    await expect(skeleton).toBeVisible()
    await expect(skeleton.locator('[data-slot="skeleton"]').first()).toHaveCSS("animation-name", "none")
    await expect(admin).toHaveCount(0)
    const box = await skeleton.boundingBox()
    release()
    await expect(skeleton).toHaveCount(0)
    if (outcome === "owner") {
      await expect(admin.getByRole("link")).toHaveCount(3)
      expect(await admin.boundingBox()).toEqual(box)
    } else {
      await expect(admin).toHaveCount(0)
    }
  })
}

for (const mobile of [false, true]) {
  test(`더보기에서 GitHub 인증을 시작하고 로그인 후에는 관리자 메뉴를 표시한다 (${mobile ? "모바일" : "데스크톱"})`, async ({ page }) => {
    let loginRequests = 0
    let sessionRequests = 0
    let logoutRequests = 0
    await page.route("**/__writer/login", route => {
      loginRequests++
      return route.fulfill({ status: 303, headers: { location: "/admin/" } })
    })
    await page.route("**/__writer/session", route => {
      sessionRequests++
      return route.fulfill({ json: { authenticated: logoutRequests === 0 } })
    })
    await page.route("**/__writer/logout", route => {
      expect(route.request().method()).toBe("POST")
      logoutRequests++
      return route.fulfill({ json: {} })
    })
    await page.route("**/__writer/drafts", route => route.fulfill({ json: [] }))
    await page.route("**/__writer/settings", route => route.fulfill({ json: { version: "current", settings } }))
    await page.setViewportSize(mobile ? { width: 320, height: 720 } : { width: 1440, height: 900 })
    await page.goto("/")
    const openSidebar = async () => {
      if (mobile) await page.getByRole("button", { name: "메뉴 열기", exact: true }).click()
    }
    const more = page.getByRole("button", { name: "블로그 정보 더보기", exact: true })
    const login = page.getByRole("menuitem", { name: "GitHub 로그인", exact: true })
    const logout = page.getByRole("menuitem", { name: "로그아웃", exact: true })
    const admin = page.getByRole("group", { name: "관리자", exact: true })
    const checkAccountRowRemoved = async () => {
      const main = page.getByRole("main")
      await expect(main.getByText("devy1540", { exact: true })).toHaveCount(0)
      await expect(main.getByRole("button", { name: "로그아웃" })).toHaveCount(0)
    }
    await openSidebar()
    await expect(admin).toHaveCount(0)
    await more.click()
    await expect(login).toBeVisible()
    await expect(logout).toHaveCount(0)
    await expect.poll(async () => (await login.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    expect(loginRequests).toBe(0)
    expect(sessionRequests).toBe(0)
    if (mobile) await login.click()
    else await login.press("Enter")
    await expect(page).toHaveURL(/\/admin\/$/)
    await expect(page.getByRole("main").getByRole("link", { name: "새 글 쓰기" })).toBeVisible()
    await checkAccountRowRemoved()
    expect(loginRequests).toBe(1)
    await openSidebar()
    await expect(admin.getByRole("link")).toHaveText(["내 글", "새 글 쓰기", "블로그 설정"])
    const current = admin.locator('[aria-current="page"]')
    await expect(current).toHaveText("내 글")
    await more.click()
    await expect(page.getByRole("menuitem", { name: "단축키" })).toBeVisible()
    await expect(login).toHaveCount(0)
    await expect(logout).toBeEnabled()
    await page.keyboard.press("Escape")
    await admin.getByRole("link", { name: "블로그 설정" }).click()
    await expect(page.getByLabel("블로그 이름")).toHaveValue(settings.name)
    await checkAccountRowRemoved()
    if (mobile) await expect(admin).toBeHidden()
    await openSidebar()
    await expect(current).toHaveText("블로그 설정")
    await admin.getByRole("link", { name: "새 글 쓰기" }).click()
    await expect(page.getByLabel("글 제목")).toBeEditable()
    const firstUrl = page.url()
    await openSidebar()
    await expect(current).toHaveText("새 글 쓰기")
    await admin.getByRole("link", { name: "새 글 쓰기" }).click()
    await expect(page).toHaveURL(/\/admin\/write\/\?id=.+/)
    await expect(page).not.toHaveURL(firstUrl)
    await expect(page.getByLabel("글 제목")).toBeEditable()
    await openSidebar()
    await more.click()
    if (mobile) await logout.click()
    else await logout.press("Enter")
    await expect(page).toHaveURL(/\/admin\/$/)
    await expect(page.getByRole("button", { name: "GitHub로 로그인" })).toBeEnabled()
    await openSidebar()
    await expect(admin).toHaveCount(0)
    await more.click()
    await expect(login).toBeVisible()
    await expect(logout).toHaveCount(0)
    expect(logoutRequests).toBe(1)
  })
}

test("미저장 설정을 보호하고 더보기에서 로그아웃 실패 후 재시도한다", async ({ page }) => {
  let attempts = 0
  await page.route("**/__writer/session", route => route.fulfill({ json: { authenticated: attempts < 2 } }))
  await page.route("**/__writer/settings", route => route.fulfill({ json: { version: "current", settings } }))
  await page.route("**/__writer/logout", route => {
    attempts++
    return route.fulfill({ status: attempts === 1 ? 503 : 200, json: {} })
  })
  await page.goto("/admin/?view=settings")
  await page.getByLabel("슬로건").fill("저장 전")
  const more = page.getByRole("button", { name: "블로그 정보 더보기" })
  const logout = page.getByRole("menuitem", { name: "로그아웃" })
  await more.click()
  await expect(logout).toBeDisabled()
  await expect(page.getByRole("menu")).toContainText("변경사항을 저장하거나 취소")
  expect(attempts).toBe(0)
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "변경 취소" }).click()
  await more.click()
  await logout.click()
  await expect(page.getByRole("alert")).toContainText("로그아웃에 실패했습니다")
  await logout.click()
  await expect(page.getByRole("button", { name: "GitHub로 로그인" })).toBeEnabled()
  expect(attempts).toBe(2)
})
