import { existsSync } from "node:fs"
import { expect, test } from "@playwright/test"

test.skip(!process.env.CI && !existsSync("dist/storybook/index.json"), "pnpm build:pages로 가이드와 Storybook을 함께 빌드합니다.")

test.beforeEach(async ({ page }) => {
  await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1"
    ? route.continue()
    : route.abort())
})

test("guide embeds the published button with working Storybook controls", async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 1024 })
  await page.goto("/design-system/")
  await page.getByRole("link", { name: "Button", exact: true }).first().click()
  const frame = page.frameLocator("main iframe")
  const preview = frame.frameLocator("#storybook-preview-iframe")
  const button = preview.getByRole("button", { name: "글 목록 보기" })
  await expect(button).toHaveAttribute("data-variant", "default")
  await frame.locator("select").first().selectOption({ label: "outline" })
  await expect(button).toHaveAttribute("data-variant", "outline")
  await frame.getByText("light", { exact: true }).first().click()
  await frame.getByText("dark", { exact: true }).first().click()
  await expect(preview.locator("html")).toHaveClass(/dark/)
  const discovery = await page.locator('link[type="application/json+oembed"]').getAttribute("href")
  expect(discovery).toBe("https://dev.devy.dev/design-system/button/oembed.json")
  const response = await request.get("/design-system/button/oembed.json")
  expect((await response.json()).html).toContain("https://dev.devy.dev/storybook/?path=/story/components-button--playground")
})

test("the guide and all stories render at mobile width without analytics requests", async ({ page, request }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const errors: string[] = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("request", req => {
    if (req.url().includes("script.google.com")) errors.push(req.url())
  })
  await page.goto("/design-system/post-list/")
  const list = page.frameLocator("main iframe").frameLocator("#storybook-preview-iframe")
  await expect(list.locator("main h3")).toHaveCount(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  const { entries } = await (await request.get("/storybook/index.json")).json()
  for (const id of Object.keys(entries)) {
    await page.goto("/storybook/iframe.html?viewMode=story&id=" + id)
    await expect(page.locator("#storybook-root main"), id).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBeLessThanOrEqual(360)
  }
  expect(errors).toEqual([])
})

test("Circular Geometric and blog pages appear in one guide", async ({ page }) => {
  await page.goto("/design-system/")
  const nav = page.getByRole("navigation", { name: "디자인 가이드" })
  await expect(nav.locator("li").filter({ has: page.getByRole("link", { name: "Devy Blog", exact: true }) }).locator("ul a")).toHaveCount(9)
  await nav.getByRole("link", { name: "Circular Geometric" }).click()
  await expect(page.locator("main h1")).toHaveText("Circular Geometric")
  await expect(page.locator("main iframe")).toHaveAttribute("src", /^\/devy1540\/\?path=\/story\/cg-identity--markers&/)
  await expect(page.getByRole("link", { name: "공통 명세 v3와 도면" })).toHaveAttribute("href", /github\.com\/devy1540\/devy1540\/blob/)
  await nav.getByRole("link", { name: "Devy Blog" }).click()
  await expect(page.locator("main h1")).toHaveText("Devy Blog")
  await expect(page.locator("main iframe")).toHaveCount(0)
  await page.locator("main").getByRole("link", { name: "Button" }).click()
  await expect(page).toHaveURL(/\/design-system\/button\/$/)
  await expect(page.locator("main iframe")).toHaveAttribute("src", /components-button--playground/)
})

test("the blog inherits core colors in both modes and keeps its own accent", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("main h1")).toBeVisible()
  const values = await page.evaluate(() => {
    const root = document.documentElement
    function sample(dark: boolean, color: string) {
      root.classList.toggle("dark", dark)
      root.dataset.color = color
      const css = getComputedStyle(root)
      const read = (name: string) => css.getPropertyValue("--" + name).trim()
      return { base: read("cg-primary"), active: read("primary"), font: getComputedStyle(document.body).fontFamily }
    }
    return { light: sample(false, ""), dark: sample(true, ""), violet: sample(true, "violet") }
  })
  const { light, dark, violet } = values
  expect(light.font).toContain("Pretendard")
  expect(light.base).toBeTruthy()
  expect(light.active).toBe(light.base)
  expect(dark.base).not.toBe(light.base)
  expect(dark.active).toBe(dark.base)
  expect(violet.base).toBe(dark.base)
  expect(violet.active).not.toBe(dark.active)
})
