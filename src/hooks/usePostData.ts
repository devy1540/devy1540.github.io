import { useCallback, useEffect, useSyncExternalStore } from "react"
import type { Language } from "@/i18n"
import { getPostDataVersion, getServerPostDataVersion, subscribePostData, loadPostContent, hasPostContent, hasPostContentError, getSearchStatus, getPostSearchText, loadPostSearch } from "@/lib/posts"

export function usePostContent(slug: string | undefined, language: Language) {
  const getStatus = useCallback(() => {
    if (slug && hasPostContent(slug, language)) return "ready"
    if (slug && hasPostContentError(slug, language)) return "error"
    return "idle"
  }, [slug, language])
  const status = useSyncExternalStore(subscribePostData, getStatus, getStatus)
  useEffect(() => {
    if (slug) void loadPostContent(slug, language).catch(() => undefined)
  }, [slug, language])
  return { loaded: status === "ready", error: status === "error" }
}

export function usePostSearchIndex(enabled: boolean, language: Language) {
  useSyncExternalStore(subscribePostData, getPostDataVersion, getServerPostDataVersion)
  useEffect(() => {
    if (enabled) void loadPostSearch(language)
  }, [enabled, language])
  const status = getSearchStatus(language)
  return { texts: getPostSearchText(language), loading: enabled && (status === "idle" || status === "loading"), error: enabled && status === "error" }
}
