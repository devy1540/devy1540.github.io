import assert from "node:assert/strict"
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import Markdown from "react-markdown"
import { SITE } from "../src/lib/seo.ts"

const docs = "docs/design-system"
const output = "dist/design-system"
const entries = JSON.parse(readFileSync("dist/storybook/index.json", "utf8")).entries
const read = file => readFileSync(docs + "/" + file, "utf8")
const summary = read("SUMMARY.md")
const pages = [...summary.matchAll(/^[-*] \[([^\]]+)\]\((README|[a-z0-9-]+)\.md\)$/gm)]
const pathFor = name => "/design-system/" + (name === "README" ? "" : name + "/")
const book = SITE.url + "/storybook/?path=/story/"
assert(pages.some(([, , name]) => name === "README"), "Missing design system start page")
mkdirSync(output, { recursive: true })
copyFileSync("design-system/guide.css", output + "/guide.css")

// GitBook과 Pages는 같은 목차와 본문을 읽는다. 외부 HTML은 실행하지 않는다.
function markdown(source, current) {
  return h(Markdown, { skipHtml: true, components: {
    a({ href, children }) {
      if (href?.endsWith(".md")) {
        const name = href.slice(0, -3)
        assert(pages.some(([, , slug]) => slug === name), "Unknown page: " + href)
        return h("a", { href: pathFor(name), "aria-current": name === current ? "page" : undefined }, children)
      }
      return h("a", { href }, children)
    },
  } }, source)
}

for (const [, label, slug] of pages) {
  const path = pathFor(slug)
  const folder = "dist" + path
  const source = read(slug + ".md")
  const storyLinks = [...source.matchAll(/\]\((https:[^)]+)\)/g)]
    .map(([, url]) => url).filter(url => url.startsWith(book))
  for (const link of storyLinks) {
    const entry = entries[link.slice(book.length)]
    assert(entry?.type === "story", "Unknown story in " + slug + ": " + link)
  }

  const [before, embed, after] = source.split(/{% embed url="([^"]+)" %}/)
  const title = label + " · Devy Design System"
  const canonical = SITE.url + path
  mkdirSync(folder, { recursive: true })
  let frame, discovery
  if (slug !== "README") {
    assert.equal(embed, canonical, "Invalid GitBook embed URL in " + slug)
    assert(storyLinks.length && !after.includes("{% embed"), "Expected one example in " + slug)
    const id = storyLinks[0].slice(book.length)
    const panel = id.startsWith("foundations-") || id.startsWith("components-card--") ? "0" : "bottom"
    const src = "/storybook/?path=/story/" + id + "&singleStory=true&shortcuts=false&panel=" + panel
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
        h("a", { href: "/storybook/" }, "Storybook ↗")),
      h("div", { className: "layout" },
        h("nav", { "aria-label": "디자인 가이드" }, markdown(summary.replace(/^# .+$/m, ""), slug)),
        h("main", null, markdown(before, slug), frame, after && markdown(after, slug)))))
  writeFileSync(folder + "index.html", "<!doctype html>" + renderToStaticMarkup(html))
}
console.log("Design system:", pages.length, "pages,", Object.keys(entries).length, "stories")
