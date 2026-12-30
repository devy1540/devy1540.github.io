import { ko, en, type Language } from "../i18n/translations"
import { localizePath } from "./i18n-routing"
import { SITE, type SeoOptions } from "./seo"
import { homeMetadata } from "./site-settings"

export const STATIC_PAGE_PATHS = ["/", "/posts/", "/tags/", "/series/", "/search/", "/analytics/", "/about/", "/privacy/"] as const
export type StaticPagePath = typeof STATIC_PAGE_PATHS[number]

const NOINDEX_STATIC_PATHS = new Set<StaticPagePath>(["/search/", "/analytics/", "/privacy/"])

export function staticPageSeo(path: StaticPagePath, language: Language) {
  const t = language === "ko" ? ko : en
  const pages: Record<StaticPagePath, { title: string; description: string; ogTitle?: string; ogDescription?: string }> = {
    "/": homeMetadata(SITE, language),
    "/posts/": { title: t.common.posts, description: t.posts.description },
    "/tags/": { title: t.common.tags, description: t.tags.description },
    "/series/": { title: t.common.series, description: t.series.description },
    "/search/": { title: t.common.posts, description: t.posts.description },
    "/analytics/": { title: t.common.analytics, description: t.analytics.description },
    "/about/": { title: t.common.about, description: t.about.description },
    "/privacy/": { title: t.common.privacy, description: language === "en" ? "Privacy policy for dev.devy.dev." : "dev.devy.dev의 개인정보처리방침입니다." },
  }
  const noindex = NOINDEX_STATIC_PATHS.has(path)
  const localizedUrl = localizePath(path, language)
  return {
    ...pages[path],
    url: localizedUrl,
    noindex,
    canonicalPath: localizedUrl,
    alternateUrls: noindex ? undefined : { ko: localizePath(path, "ko"), en: localizePath(path, "en") },
  } satisfies SeoOptions
}
