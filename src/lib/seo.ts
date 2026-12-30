import type { Language } from "../i18n/translations"
import settings from "../../content/settings.json" with { type: "json" }
import { imagePath, settingsError } from "./site-settings.ts"

const error = settingsError(settings)
if (error) throw new Error(error)

const url = "https://dev.devy.dev"
export const SITE = {
  ...settings,
  url,
  imageUrl: url + imagePath(settings.image),
}

export interface SeoOptions {
  title?: string
  description?: string
  ogTitle?: string
  ogDescription?: string
  url?: string
  type?: string
  noindex?: boolean
  canonicalPath?: string
  alternateUrls?: Partial<Record<Language, string>>
  datePublished?: string
  dateModified?: string
}

export function canonicalUrl(path = "/"): string {
  const url = new URL(path, `${SITE.url}/`)
  if (url.origin !== SITE.url) throw new Error(`SEO URL must belong to ${SITE.url}: ${path}`)
  url.pathname = url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`
  // Fragments select a position/filter in a document, never a separate canonical.
  url.hash = ""
  return url.href
}

export function languageAlternates(paths?: SeoOptions["alternateUrls"]) {
  return [
    ...(paths?.ko ? [{ hreflang: "ko-KR", href: canonicalUrl(paths.ko) }] : []),
    ...(paths?.en ? [{ hreflang: "en", href: canonicalUrl(paths.en) }] : []),
    ...(paths?.ko ? [{ hreflang: "x-default", href: canonicalUrl(paths.ko) }] : []),
  ]
}

export function resolveSeo(options: SeoOptions, language: Language) {
  const title = options.title ? `${options.title} | ${SITE.name}` : SITE.name
  const description = options.description || SITE[language].description
  const previewTitle = options.ogTitle || title
  const previewDescription = options.ogDescription || description
  const url = canonicalUrl(options.canonicalPath ?? options.url)
  const meta: { key: "name" | "property"; name: string; content: string }[] = [
    { key: "name", name: "description", content: description },
    { key: "name", name: "robots", content: options.noindex ? "noindex, nofollow" : "index, follow" },
    { key: "property", name: "og:title", content: previewTitle },
    { key: "property", name: "og:description", content: previewDescription },
    { key: "property", name: "og:url", content: url },
    { key: "property", name: "og:type", content: options.type || "website" },
    { key: "property", name: "og:site_name", content: SITE.name },
    { key: "property", name: "og:locale", content: language === "ko" ? "ko_KR" : "en_US" },
    { key: "property", name: "og:image", content: SITE.imageUrl },
    { key: "property", name: "og:image:width", content: "1200" },
    { key: "property", name: "og:image:height", content: "630" },
    { key: "property", name: "og:image:alt", content: SITE[language].imageAlt },
    { key: "name", name: "twitter:card", content: "summary_large_image" },
    { key: "name", name: "twitter:title", content: previewTitle },
    { key: "name", name: "twitter:description", content: previewDescription },
    { key: "name", name: "twitter:image", content: SITE.imageUrl },
    { key: "name", name: "twitter:image:alt", content: SITE[language].imageAlt },
  ]
  if (options.type === "article" && !options.noindex) {
    if (options.datePublished) meta.push({ key: "property", name: "article:published_time", content: options.datePublished })
    if (options.dateModified) meta.push({ key: "property", name: "article:modified_time", content: options.dateModified })
  }
  return {
    title, meta, url,
    alternates: options.noindex ? [] : languageAlternates(options.alternateUrls),
    feedUrl: `${SITE.url}${language === "en" ? "/en" : ""}/rss.xml`,
  }
}

export function escapeMarkup(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")
}

export function renderSeoHead(options: SeoOptions, language: Language) {
  const seo = resolveSeo(options, language)
  return [
    `<title>${escapeMarkup(seo.title)}</title>`,
    ...seo.meta.map(tag => `<meta ${tag.key}="${tag.name}" content="${escapeMarkup(tag.content)}" data-seo="true" />`),
    `<link rel="canonical" href="${escapeMarkup(seo.url)}" data-seo="true" />`,
    ...seo.alternates.map(alt => `<link rel="alternate" hreflang="${alt.hreflang}" href="${escapeMarkup(alt.href)}" data-seo="true" />`),
    `<link rel="alternate" type="application/rss+xml" title="${escapeMarkup(SITE.name)} RSS" href="${seo.feedUrl}" data-seo="true" />`,
    `<link rel="sitemap" type="application/xml" title="Sitemap" href="${SITE.url}/sitemap.xml" />`,
  ].join("\n    ")
}
