import { test, expect } from "@playwright/test"

interface NativeTransitionRecord {
  path: string
  bodyReady: boolean
  panelTop: number | undefined
  previousPanelTop: number | undefined
  headerAnimation?: string
  underlineDuration?: number
  panelAnimation: string
  duration: number | undefined
  finished: boolean
}

declare global {
  interface Window { nativeTransitionRecords: NativeTransitionRecord[]; clickedSeriesPanelTop: number | undefined }
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.route("**/*", route => {
    const url = new URL(route.request().url())
    if (url.hostname === "127.0.0.1") return route.continue()
    if (url.hostname === "script.google.com") return route.fulfill({ json: { totalViews: 8, pages: {}, daily: [] } })
    return route.abort()
  })
  await page.addInitScript(() => {
    window.nativeTransitionRecords = []
    document.addEventListener("click", event => {
      const panel = event.target instanceof Element ? event.target.closest(".post-series-navigation") : null
      window.clickedSeriesPanelTop = panel?.getBoundingClientRect().top
    }, true)
    const start = document.startViewTransition.bind(document)
    document.startViewTransition = (...args: Parameters<Document["startViewTransition"]>) => {
      const record: NativeTransitionRecord = { path: location.pathname, bodyReady: false, panelTop: undefined, previousPanelTop: window.clickedSeriesPanelTop, panelAnimation: "", duration: undefined, finished: false }
      window.nativeTransitionRecords.push(record)
      const transition = start(...args)
      void transition.ready.then(() => {
        record.path = location.pathname
        record.bodyReady = !!document.querySelector("article .prose p")
        const panel = document.querySelector(".post-series-navigation")
        record.panelTop = panel?.getBoundingClientRect().top
        if (panel) record.panelAnimation = getComputedStyle(document.documentElement, "::view-transition-new(post-series-navigation)").animationName
        if (document.querySelector(".about-header")) {
          record.headerAnimation = getComputedStyle(document.documentElement, "::view-transition-new(about-header)").animationName
          const underline = document.getAnimations().find(animation => animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement === "::view-transition-group(about-indicator)")
          record.underlineDuration = underline?.effect?.getTiming().duration as number | undefined
        }
        const fade = document.getAnimations().find(animation => animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement === "::view-transition-new(root)")
        record.duration = fade?.effect?.getTiming().duration as number | undefined
      }, () => undefined)
      void transition.finished.then(() => { record.finished = true })
      return transition
    }
  })
})

test("native navigation uses one content fade while the CSS fallback remains inactive", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("button", { name: "글 검색", exact: true })).toBeEnabled()
  await page.getByRole("link", { name: "글 목록", exact: true }).click()
  await expect.poll(() => page.evaluate(() => window.nativeTransitionRecords.at(-1)?.finished)).toBe(true)
  const record = await page.evaluate(() => window.nativeTransitionRecords.at(-1)!)
  expect(record.path).toBe("/posts/")
  expect(record.duration).toBe(180)
  await expect(page.locator(".page-transition")).toHaveCSS("animation-name", "none")
})

test("series navigation keeps the panel and keyboard focus while waiting for the article body", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.route("**/assets/i18n-03-rollout-killswitch-*.js", async route => {
    await new Promise(resolve => setTimeout(resolve, 300))
    await route.continue()
  })
  await page.goto("/posts/i18n-02-language-pack-gcs/")
  await expect(page.getByRole("button", { name: "글 검색", exact: true })).toBeEnabled()
  const panel = page.locator(".post-series-navigation")
  const next = panel.locator('a[href="/posts/i18n-03-rollout-killswitch/"]')
  await next.focus()
  await page.keyboard.press("Enter")
  await expect.poll(() => page.evaluate(() => window.nativeTransitionRecords.at(-1)?.finished)).toBe(true)
  const record = await page.evaluate(() => window.nativeTransitionRecords.at(-1)!)
  expect(record.bodyReady).toBe(true)
  expect(record.panelAnimation).toBe("none")
  expect(record.previousPanelTop).toBeDefined()
  expect(Math.abs(record.panelTop! - record.previousPanelTop!)).toBeLessThan(1)
  await expect(next).toBeFocused()
  await expect(next).toHaveAttribute("aria-current", "page")
  const count = await page.evaluate(() => window.nativeTransitionRecords.length)
  await next.click()
  expect(await page.evaluate(() => window.nativeTransitionRecords.length)).toBe(count)
})

test("reduced motion bypasses native transitions and CSS fades", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await expect(page.getByRole("button", { name: "글 검색", exact: true })).toBeEnabled()
  await page.getByRole("link", { name: "글 목록", exact: true }).click()
  await expect(page.locator("main h1")).toHaveText("글 목록")
  expect(await page.evaluate(() => window.nativeTransitionRecords.length)).toBe(0)
  await expect(page.locator(".page-transition")).toHaveCSS("animation-name", "none")
})

for (const width of [390, 1280]) {
  test("About tabs move the underline and keep the header fixed at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 })
    await page.goto("/about/")
    const tabs = page.locator("#about-tabs")
    const header = page.locator(".about-header")
    const originalTop = await header.evaluate(el => el.getBoundingClientRect().top)
    const records = () => page.evaluate(() => window.nativeTransitionRecords)
    let count = 0
    for (const name of [/포트폴리오/, /기술·자격/, /소개/]) {
      const button = tabs.getByRole("button", { name })
      await button.click()
      count++
      await expect(button).toHaveAttribute("aria-pressed", "true")
      await expect.poll(async () => (await records())[count - 1]?.finished).toBe(true)
      expect((await records()).at(-1)).toMatchObject({
        duration: 180, underlineDuration: 180, headerAnimation: "none",
      })
      expect(await header.evaluate(el => el.getBoundingClientRect().top)).toBe(originalTop)
      await button.click()
      if (count === 1) await page.getByRole("button", { name: "인프라", exact: true }).click()
      expect(await records()).toHaveLength(count)
    }
    await page.getByRole("link", { name: /수업이 몰려도/ }).click()
    await expect.poll(async () => (await records())[count]?.finished).toBe(true)
    expect((await records()).at(-1)).toMatchObject({ path: "/about/projects/ai-diagnostic-pipeline/", duration: 180 })
  })
}

test("About tabs honor reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/about/")
  await page.getByRole("button", { name: "기술·자격" }).click()
  await expect(page.getByRole("heading", { name: "주요 기술" })).toBeVisible()
  expect(await page.evaluate(() => window.nativeTransitionRecords)).toHaveLength(0)
  expect(await page.locator(".about-panel").evaluate(el => el.getAnimations().length)).toBe(0)
})
