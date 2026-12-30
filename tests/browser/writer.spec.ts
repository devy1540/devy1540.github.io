import { expect, test } from "@playwright/test"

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
