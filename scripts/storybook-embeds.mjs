import assert from "node:assert/strict"
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import Markdown from "react-markdown"
import { corePath, coreStories } from "../src/circular-geometric/catalog.ts"
import { storyPath } from "../gitbook/story.ts"
import { SITE } from "../src/lib/seo.ts"

const docs = "docs/design-system"
const output = "dist/design-system"
const entries = JSON.parse(readFileSync("dist/storybook/index.json", "utf8")).entries
const read = file => readFileSync(docs + "/" + file, "utf8")
const summary = read("SUMMARY.md")
const pages = [...summary.matchAll(/^[ ]*[-*] \[([^\]]+)\]\((README|[a-z0-9-]+)\.md\)$/gm)]
const pathFor = name => "/design-system/" + (name === "README" ? "" : name + "/")
const blogBook = SITE.url + "/storybook/?path=/story/"
const coreBook = SITE.url + corePath + "?path=/story/"
for (const slug of Object.keys(coreStories)) {
  assert(pages.some(([, , name]) => name === slug), "Missing core page: " + slug)
}
assert(pages.some(([, , name]) => name === "README"), "Missing design system start page")
mkdirSync(output, { recursive: true })
copyFileSync("design-system/guide.css", output + "/guide.css")

// GitBook과 Pages는 같은 목차와 본문을 읽는다. 외부 HTML은 실행하지 않는다.
function markdown(source, current) {
  return h(Markdown, { skipHtml: true, components: {
    a({ href, children }) {
      if (href && /^[a-zA-Z0-9-]+\.md$/.test(href)) {
        const name = href.slice(0, -3)
        assert(pages.some(([, , slug]) => slug === name), "Unknown page: " + href)
        return h("a", { href: pathFor(name), "aria-current": name === current ? "page" : undefined }, children)
      }
      if (href?.startsWith(SITE.url + corePath) || href?.startsWith(SITE.url + "/storybook/")) {
        return h("a", { href: href.slice(SITE.url.length) }, children)
      }
      return h("a", { href }, children)
    },
  } }, source)
}

for (const [line, label, slug] of pages) {
  const path = pathFor(slug)
  const folder = "dist" + path
  const source = read(slug + ".md")
  const coreId = coreStories[slug]
  const book = coreId ? coreBook : blogBook
  const storyLinks = [...source.matchAll(/\]\((https:[^)]+)\)/g)]
    .map(([, url]) => url).filter(url => url.startsWith(book))
  for (const link of storyLinks) {
    const id = link.slice(book.length)
    const known = coreId ? Object.values(coreStories).includes(id) : entries[id]?.type === "story"
    assert(known, "Unknown story in " + slug + ": " + link)
  }

  const [before, story, after, extra] = source.split(/^```devystory\r?\n([^\r\n]+)\r?\n```\s*$/gm)
  const title = label + " · Devy Design System"
  const canonical = SITE.url + path
  mkdirSync(folder, { recursive: true })
  let frame, discovery
  // 제품 아래의 세부 문서에는 스토리가 필수다. 상위 소개 문서는 선택할 수 있다.
  if (coreId || line.startsWith(" ") || story !== undefined) {
    if (coreId) assert.equal(story?.trim(), coreId, "Wrong core story in " + slug)
    const src = storyPath(story)
    assert(src && extra === undefined, "Expected one devystory example in " + slug)
    assert.equal(storyLinks[0], book + story.trim(), "Mismatched Storybook link in " + slug)
    const props = { title: label + " · Storybook", width: "100%", height: 580 }
    frame = h("iframe", { ...props, src })
    discovery = h("link", { rel: "alternate", type: "application/json+oembed", href: canonical + "oembed.json", title })
    writeFileSync(folder + "oembed.json", JSON.stringify({
      version: "1.0", type: "rich", title, provider_name: "Devy Design System",
      width: 800, height: props.height,
      html: renderToStaticMarkup(h("iframe", { ...props, src: SITE.url + src })),
    }))
  }

  const html = h("html", { lang: "ko" },
    h("head", null,
      h("meta", { charSet: "utf-8" }),
      h("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }),
      h("meta", { name: "robots", content: "noindex, follow" }),
      h("title", null, title), discovery,
      h("link", { rel: "stylesheet", href: "/design-system/guide.css" })),
    h("body", null,
      h("header", null,
        h("a", { href: "/design-system/" }, h("strong", null, "Devy"), " Design System"),
        h("div", null,
          h("a", { href: "https://devy-archive.gitbook.io/design-system" }, "GitBook ↗"),
          h("a", { href: corePath }, "통합 Storybook ↗"),
          h("a", { href: "/storybook/" }, "블로그 Storybook ↗"))),
      h("div", { className: "layout" },
        h("nav", { "aria-label": "디자인 가이드" }, markdown(summary.replace(/^# .+$/m, ""), slug)),
        h("main", null, markdown(before, slug), frame, after && markdown(after, slug)))))
  writeFileSync(folder + "index.html", "<!doctype html>" + renderToStaticMarkup(html))
}
console.log("Design system:", pages.length, "pages,", Object.keys(entries).length, "stories")
