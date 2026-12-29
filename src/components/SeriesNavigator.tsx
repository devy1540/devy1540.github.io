import { useLayoutEffect, useRef, type MouseEvent } from "react"
import { useLocation } from "react-router-dom"
import { AppLink } from "@/components/AppLink"
import { ChevronDown, ListOrderedIcon } from "lucide-react"
import { getSeriesPosts, preloadPostForPath } from "@/lib/posts"
import { cn } from "@/lib/utils"
import { analytics } from "@/lib/analytics"
import { postPath } from "@/lib/i18n-routing"
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible"
import type { PostMeta } from "@/types/post"
import type { Language } from "@/i18n"

interface SeriesNavigatorProps {
  series: string
  currentSlug: string
  language: Language
}

export function SeriesNavigator({ series, currentSlug, language }: SeriesNavigatorProps) {
  const location = useLocation()
  const panelRef = useRef<HTMLDivElement>(null)
  const pendingTop = useRef<number | null>(null)
  const posts = getSeriesPosts(series, language)
  const currentIndex = posts.findIndex((p) => p.slug === currentSlug)

  useLayoutEffect(() => {
    const top = pendingTop.current
    pendingTop.current = null
    if (top === null || !location.state?.preserveScroll || !panelRef.current) return
    window.scrollBy({ top: panelRef.current.getBoundingClientRect().top - top, behavior: "instant" })
  }, [currentSlug, language, location.key, location.state])

  function handleClick(event: MouseEvent<HTMLAnchorElement>, slug: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (slug === currentSlug) {
      event.preventDefault()
      return
    }
    pendingTop.current = panelRef.current?.getBoundingClientRect().top ?? null
    analytics.clickSeriesNav(series, slug)
  }

  function prefetch(slug: string) {
    if (slug !== currentSlug) void preloadPostForPath(postPath(slug, language))
  }

  if (posts.length < 2) return null

  return (
    <Collapsible ref={panelRef} defaultOpen className="post-series-navigation group/series rounded-lg border bg-card p-4 mb-8">
      <CollapsibleTrigger className="flex items-center gap-2 w-full cursor-pointer">
        <ChevronDown
          className="size-4 text-muted-foreground transition-transform duration-300 -rotate-90 group-data-[state=open]/series:rotate-0"
        />
        <ListOrderedIcon className="size-4 text-primary" />
        <span className="text-sm font-medium">{series}</span>
        <span className="text-xs text-muted-foreground ml-auto">
          {currentIndex + 1} / {posts.length}
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden">
        <ol className="space-y-1 mt-3">
          {posts.map((post: PostMeta, i: number) => (
            <li key={post.slug}>
              <AppLink
                to={postPath(post.slug, language)}
                preventScrollReset
                state={{ preserveScroll: true }}
                aria-current={post.slug === currentSlug ? "page" : undefined}
                onPointerEnter={() => prefetch(post.slug)}
                onFocus={() => prefetch(post.slug)}
                onTouchStart={() => prefetch(post.slug)}
                onClick={(event) => handleClick(event, post.slug)}
                className={cn("flex items-center gap-2 text-sm py-1 px-2 rounded-md transition-colors", post.slug === currentSlug
                  ? "bg-accent text-accent-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50")}
              >
                <span className={cn("text-xs", post.slug === currentSlug && "text-primary")}>{i + 1}.</span>
                {post.title}
              </AppLink>
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  )
}
