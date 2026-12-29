import { expect, test } from "@playwright/test"

test("both About downloads and all preview pages are published", async ({ request }) => {
  for (const [name, pages] of [["resume", 2], ["portfolio", 20]] as const) {
    const base = "/about-documents/" + name
    const download = await request.get(base + ".pdf")
    expect(download.status()).toBe(200)
    expect(download.headers()["content-type"]).toContain("application/pdf")
    for (let page = 1; page <= pages; page++) {
      const number = String(page).padStart(String(pages).length, "0")
      const preview = await request.head(base + "-" + number + ".png")
      expect(preview.status(), preview.url()).toBe(200)
      expect(preview.headers()["content-type"]).toContain("image/png")
    }
  }
})

for (const prefix of ["", "/en"]) {
  test("portfolio navigation and document links " + (prefix || "/ko"), async ({ page }) => {
    const ko = !prefix
    const errors: string[] = []
    page.on("pageerror", error => errors.push(error.message))
    page.on("console", event => { if (/hydration|React error #418|did not match/i.test(event.text())) errors.push(event.text()) })
    const button = (name: string) => page.getByRole("button", { name, exact: true })
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort())
    await page.goto(prefix + "/about/")
    const main = page.getByRole("main")
    const career = main.locator("details:has(> dl) > summary")
    await expect(career.getByText(ko ? /학생과 튜터가 영어와 일본어로 대화하는 회화 수업 서비스입니다/ : /conversation lessons where students speak English or Japanese with a tutor/)).toBeVisible()
    await expect(career.getByText(ko ? /상담 자동화 기능/ : /customer support automation/)).toBeVisible()
    await expect(career.getByText("DataSaker", { exact: true })).toBeVisible()
    await expect(career.getByText("CloudMOA", { exact: true })).toBeVisible()
    await expect(career.getByText(ko ? /SaaS형 모니터링 시스템/ : /SaaS monitoring system/)).toBeVisible()
    await expect(career.getByText(ko ? /Kubernetes 지표를 조회/ : /viewing Kubernetes metrics/)).toBeVisible()
    await expect(career.getByText(ko ? /실시간 데이터 처리/ : /real-time data pipelines/)).toBeVisible()
    const projects = main.locator('a[href*="/about/projects/"]:visible').filter({ has: page.locator("h3") })
    const slugs = () => projects.evaluateAll(links => links.map(link => link.getAttribute("href")?.split("/").at(-2)))
    expect(await slugs()).toEqual(["ai-diagnostic-pipeline", "payment-system", "ai-agent-workflow"])
    for (const width of [320, 375, 768, 815, 1280]) {
      await page.setViewportSize({ width, height: 860 })
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    await page.setViewportSize({ width: 375, height: 820 })
    await button(ko ? "이력서 PDF" : "Resume PDF (KO)").click()
    await expect(page.getByRole("dialog").getByRole("link")).toHaveAttribute("href", "/about-documents/resume.pdf")
    await button(ko ? "다음 쪽" : "Next page").click()
    await expect(page.getByRole("dialog").getByRole("img")).toHaveAttribute("src", "/about-documents/resume-2.png")
    await page.keyboard.press("Escape")
    await button(ko ? "전체 보기" : "View all").click()
    await expect(projects).toHaveCount(11)
    const allSlugs = await slugs()
    expect(allSlugs.slice(0, 3)).toEqual(["ai-diagnostic-pipeline", "payment-system", "ai-agent-workflow"])
    expect(new Set(allSlugs).size).toBe(11)
    await expect(main.getByRole("button", { name: ko ? "다음 페이지" : "Next page", exact: true })).toHaveCount(0)
    await expect(projects.filter({ hasText: ko ? "데이원컴퍼니" : "Day1 Company" })).toHaveCount(9)
    await expect(projects.filter({ hasText: ko ? "엑셈" : "EXEM" })).toHaveCount(2)
    const drawings = projects.locator("svg:visible")
    await expect(drawings).toHaveCount(11)
    expect(await drawings.evaluateAll(nodes => new Set(nodes.map(n => n.innerHTML)).size)).toBe(11)
    for (const width of [320, 375, 768, 815, 1024, 1440]) {
      await page.setViewportSize({ width, height: 820 })
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      expect(await projects.evaluateAll(rows => rows.every(row => row.scrollWidth <= row.clientWidth + 1))).toBe(true)
    }
    await page.setViewportSize({ width: 375, height: 820 })
    await button(ko ? "인프라" : "Infrastructure").click()
    await expect(projects).toHaveCount(5)
    await button("AI").click()
    await expect(projects).toHaveCount(8)
    expect(await slugs()).toEqual(allSlugs.filter(slug => !["payment-system", "student-experience", "k8s-monitoring"].includes(slug!)))
    await page.reload()
    await expect(projects).toHaveCount(8)
    await expect(button("AI")).toHaveAttribute("aria-pressed", "true")
    await main.locator('a[href$="/stt-mac-studio/"]').click()
    await expect(main.locator(".study-body")).toContainText("FLEURS")
    await page.reload()
    await expect(page.locator(".post-toc-list a").first()).toBeAttached()
    expect(errors).toEqual([])
    await expect(main.locator(".study-body table").first()).toContainText("3.4%")
    await expect(main.getByRole("button", { name: /원문|Portfolio \(KO\)/ })).toHaveCount(0)
    await main.getByRole("link", { name: ko ? "포트폴리오" : "Portfolio", exact: true }).click()
    await expect(button(ko ? "인프라" : "Infrastructure")).toHaveAttribute("aria-pressed", "true")
    await button(ko ? "전체" : "All").click()
    await expect(projects).toHaveCount(11)
    await expect(button("AI")).toHaveAttribute("aria-pressed", "false")
    await expect(button(ko ? "인프라" : "Infrastructure")).toHaveAttribute("aria-pressed", "false")
    await button(ko ? "기술·자격" : "Skills").click()
    const skills = main.locator(".about-panel > section")
    await expect(skills.locator("dt")).toHaveCount(7)
    await expect(skills.locator("dd span")).toHaveCount(30)
    await expect(skills.getByText(ko ? "AI 에이전트 및 평가" : "AI agents & evaluation")).toBeVisible()
    await expect(skills.locator("button, a")).toHaveCount(0)
    await expect(skills.locator("li time")).toHaveCount(5)
    await expect(skills.locator("li").filter({ hasText: "SQLD" })).toContainText(ko ? "한국데이터산업진흥원" : "Korea Data Agency")
    await expect(skills.locator("time").last()).toHaveText(ko ? "2017년" : "2017")
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 860 })
      await expect.poll(() => skills.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    }
  })
}

test("the table of contents and next case keep the filtered reading order", async ({ page }) => {
  await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort())
  await page.setViewportSize({ width: 1440, height: 920 })
  await page.goto("/about/#filters:tab=portfolio&category=infra")
  const main = page.getByRole("main")
  await main.getByRole("link", { name: /GPU 서버를 끄기/ }).click()
  await main.getByRole("link", { name: "인식 품질 비교", exact: true }).click()
  await expect(page).toHaveURL(/#part-1-decision-2$/)
  const back = main.getByRole("link", { name: "포트폴리오", exact: true })
  await expect(back).toHaveAttribute("href", "/about/#filters:tab=portfolio&category=infra")
  await main.getByRole("link", { name: "다음 사례 · 통합 알림 서버" }).click()
  await expect(main.getByRole("link", { name: "다음 사례 · 클라우드 비용 개선" })).toBeVisible()
  await back.click()
  await expect(main.getByRole("button", { name: "인프라" })).toHaveAttribute("aria-pressed", "true")
  await expect(main.getByRole("heading", { level: 3 })).toHaveCount(5)
})

test("payment walkthrough, recovery, and the blog table of contents work in place", async ({ page }) => {
  await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort())
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/about/projects/payment-system/")
  const article = page.locator("main article")
  await article.getByRole("button", { name: "한 단계씩 보기" }).first().click()
  await article.getByRole("button", { name: "다음 단계" }).click()
  await expect(article.getByRole("button", { name: "이전 단계" })).toBeEnabled()
  const toc = page.locator(".post-toc-panel")
  await toc.getByRole("link", { name: "중복 승인 알림" }).click()
  await expect(page).toHaveURL(/#part-2-work-2$/)
  await article.getByRole("radio", { name: "다시 온 알림" }).click()
  await expect(article.getByText("또 발급하지 않음", { exact: true })).toBeVisible()
  await article.getByRole("radio", { name: "발급 중 서버가 멈춤" }).click()
  await expect(article.getByText("수강권 다시 발급", { exact: true })).toBeVisible()
  await expect(article).toContainText("2026년 11월")
  await expect(article.locator('a[href^="/posts/payment-system-"]')).toHaveCount(2)
  await article.getByRole("link", { name: /다음 사례/ }).click()
  await expect(toc.getByRole("link", { name: "독립 리뷰" })).toBeVisible()
  await expect(toc.getByRole("link", { name: "중복 승인 알림" })).toHaveCount(0)
})

test("all localized projects have standalone content and fit small screens", async ({ page }) => {
  await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort())
  const errors: string[] = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", event => { if (/hydration|React error #418|did not match/i.test(event.text())) errors.push(event.text()) })
  for (const prefix of ["", "/en"]) {
    await page.goto(prefix + "/about/")
    await page.getByRole("button", { name: prefix ? "View all" : "전체 보기", exact: true }).click()
    const cases = page.locator('main a[href*="/about/projects/"]:visible').filter({ has: page.locator("h3") })
    await expect(cases).toHaveCount(11)
    const links = await cases.evaluateAll(items => items.map(item => item.getAttribute("href")!))
    expect(links).toHaveLength(11)
    for (const url of links) {
      await page.goto(url)
      await expect(page.locator(".post-toc-list a").first()).toBeAttached()
      const article = page.locator(".study-body")
      expect(await article.locator("[data-toc-label]").count()).toBeGreaterThanOrEqual(4)
      await expect(page.locator('main article a[href$=".pdf"], main article a[href*="/about-documents/"]')).toHaveCount(0)
      await expect(page.locator("main article").getByRole("button", { name: /원문|PDF|Portfolio \(KO\)/ })).toHaveCount(0)
      await expect(page.locator("main article img")).toHaveCount(0)
      for (const width of [360, 814, 1280, 1440]) {
        await page.setViewportSize({ width, height: 850 })
        expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(width)
      }
    }
  }
  expect(errors).toEqual([])
})

for (const prefix of ["", "/en"]) {
  test("portfolio details retain the source context and show the two audio paths " + (prefix || "/ko"), async ({ page }) => {
    const ko = !prefix
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort())
    const article = page.locator("main article")
    async function project(slug: string) {
      await page.goto(prefix + "/about/projects/" + slug + "/")
      await expect(page.locator(".post-toc-list a").first()).toBeAttached()
    }
    await project("payment-system")
    await expect(article.locator("h1")).toContainText(ko ? "같은 결제의 승인 알림" : "same payment notification")
    await project("ai-diagnostic-pipeline")
    for (const term of ["Redis", "OpenAI", "Gemini", "SRT", ko ? "1분간" : "one minute", ko ? "푸시·알림톡" : "Kakao AlimTalk"]) {
      await expect(article).toContainText(term)
    }
    await project("cs-automation")
    for (const percentage of ["29%", "71%", "7%", "93%"]) await expect(article.locator("dl").last()).toContainText(percentage)
    await project("notification-server")
    await expect(article).toContainText("Amazon SQS · Pub/Sub")
    await expect(article).toContainText(ko ? "발송 채널 선택·결과 기록" : "select a channel and record delivery")
    await project("student-experience")
    await expect(article).toContainText(ko ? "2026년 8월" : "August 2026")
    await project("data-pipeline")
    await expect(article).toContainText(ko ? "SaaS형 모니터링" : "SaaS monitoring")
    await project("ai-agent-workflow")
    await expect(article.getByText("WebSocket", { exact: true }).first()).toBeVisible()
    await expect(article).toContainText("JSON-RPC")
    await expect(article).toContainText(ko ? "도입 전후 각 2주간" : "two weeks before and two weeks after")
    await project("student-web-csr")
    await expect(article.getByText(ko ? "렌더링한 화면" : "Rendered page", { exact: true })).toBeVisible()
    await project("stt-mac-studio")
    const figure = article.locator("figure")
    await expect(figure).toContainText(ko ? "저장한 결과 재사용" : "Reuse saved result")
    await expect(figure).toContainText(ko ? "이 음원만 재시도" : "Retry this track only")
    await article.getByRole("radio", { name: ko ? "재시도도 실패" : "Retry fails", exact: true }).click()
    await expect(figure).toContainText(ko ? "자막 생성 중단" : "Stop without generating subtitles")
    await article.getByRole("radio", { name: ko ? "둘 다 성공" : "Both succeed", exact: true }).click()
    await expect(figure).toContainText(ko ? "시간순으로" : "merge them by timestamp")
    await expect(figure).not.toContainText(ko ? "재사용" : "Reuse")
  })
}

for (const prefix of ["", "/en"]) {
  test("career shows contributions and preserves all supporting projects " + (prefix || "/ko"), async ({ page, request }) => {
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort())
    await page.goto(prefix + "/about/")
    const main = page.getByRole("main")
    const companies = main.locator("details:has(> dl)")
    await expect(companies).toHaveCount(2)
    const day1 = companies.nth(0)
    const exem = companies.nth(1)
    await expect(day1.locator("dl")).toBeVisible()
    await expect(exem.locator("dl")).toBeHidden()
    await expect(day1.locator("dt")).toHaveCount(4)
    await expect(day1).toContainText("94.7%")
    await expect(day1).toContainText("KMS")
    await expect(day1.getByRole("link")).toHaveCount(6)
    await exem.locator("summary").click()
    await expect(exem.locator("dl")).toBeVisible()
    await expect(exem.locator("dt")).toHaveCount(3)
    await expect(exem).toContainText("Nexus")
    await expect(exem).toContainText("45,000")
    await expect(exem.getByRole("link")).toHaveCount(3)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await expect.poll(() => companies.evaluateAll(els => els.every(el => el.scrollWidth <= el.clientWidth + 1))).toBe(true)
    }
    const references = await companies.locator("a").evaluateAll(links => links.map(link => link.getAttribute("href")!))
    expect(new Set(references).size).toBe(9)
    for (const href of references) {
      expect(href.startsWith(prefix + "/about/projects/")).toBe(true)
      expect((await request.get(href)).status()).toBe(200)
    }
    await day1.locator("summary").click()
    await expect(day1.locator("dl")).toBeHidden()
    await expect(exem.locator("dl")).toBeVisible()
    await main.getByRole("button", { name: prefix ? "View all" : "전체 보기", exact: true }).click()
    const archive = main.locator("details:visible").filter({ hasText: prefix ? "Project archive" : "기존 프로젝트 기록" })
    await archive.locator("summary").click()
    await expect(archive.getByRole("link")).toHaveCount(4)
  })
}
