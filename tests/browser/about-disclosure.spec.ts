import { expect, test, type Locator } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort())
})

async function observeToggle(details: Locator) {
  return details.evaluate(async element => {
    const summary = element.querySelector("summary")!
    const arrow = summary.querySelector("svg")!
    const read = () => ({
      height: element.getBoundingClientRect().height,
      opacity: Number(getComputedStyle(element, "::details-content").opacity),
      arrow: getComputedStyle(arrow).rotate,
    })
    const frames = [read()]
    summary.click()
    for (let i = 0; i < 60; i++) {
      await new Promise(requestAnimationFrame)
      frames.push(read())
      if (i > 1 && !element.getAnimations({ subtree: true }).length) break
    }
    return frames
  })
}

for (const width of [375, 1280]) {
  test("About disclosure opens and closes smoothly at " + width, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.setViewportSize({ width, height: 860 })
    await page.goto("/about/")
    await expect(page.getByRole("button", { name: "글 검색", exact: true })).toBeEnabled()
    const exem = page.locator("main details").filter({ hasText: "엑셈" }).filter({ has: page.locator("dl") })
    for (const opening of [true, false]) {
      const frames = await observeToggle(exem)
      const first = frames[0]!
      const last = frames.at(-1)!
      const low = Math.min(first.height, last.height)
      const high = Math.max(first.height, last.height)
      expect(last.height > first.height).toBe(opening)
      expect(frames.some(f => f.height > low + 5 && f.height < high - 5)).toBe(true)
      expect(frames.some(f => f.opacity > 0 && f.opacity < 1)).toBe(true)
      expect(frames.some(f => f.arrow !== first.arrow && f.arrow !== last.arrow)).toBe(true)
      expect(last.opacity).toBe(opening ? 1 : 0)
    }
    const toggle = exem.locator("summary")
    await toggle.focus()
    await page.keyboard.press("Enter")
    await page.keyboard.press("Space")
    await page.keyboard.press("Enter")
    await expect(exem).toHaveAttribute("open", "")
    await expect(exem.getByRole("link")).toHaveCount(3)
    await expect(toggle).toBeFocused()
    await expect.poll(() => exem.evaluate(el => !el.getAnimations({ subtree: true }).length)).toBe(true)
    expect(await exem.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true)
  })
}

test("reduced motion skips About disclosure transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/about/")
  const career = page.locator("details").filter({ hasText: "데이원컴퍼니" }).filter({ has: page.locator("dl") })
  await career.locator("summary").click()
  await expect(career.locator("dl")).toBeHidden()
  await career.locator("summary").click()
  await expect(career.locator("dl")).toBeVisible()
  expect(await career.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0)
})
