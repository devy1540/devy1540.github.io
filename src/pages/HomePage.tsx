import { SITE } from "@/lib/seo"
import { useMemo } from "react"
import { AppLink } from "@/components/AppLink"
import { getAllPosts, getAllSeries, getAllTags } from "@/lib/posts"
import { staticPageSeo } from "@/lib/page-seo"
import { useMetaTags } from "@/hooks/useMetaTags"
import { usePageViews } from "@/hooks/usePageViews"
import { PostList } from "@/components/PostList"
import { Skeleton, SkeletonGroup, SkeletonRows } from "@/components/ui/skeleton"
import { PageContainer } from "@/components/PageContainer"
import { Button } from "@/components/ui/button"
import { ArrowRight, Eye } from "lucide-react"
import { useLanguage } from "@/i18n"
import { localizePath, postPath } from "@/lib/i18n-routing"
import { StructuredData } from "@/components/StructuredData"
import { blogStructuredData, websiteStructuredData } from "@/lib/structured-data"
import { ReadingGuides } from "@/components/ReadingGuides"

export function HomePage() {
  const { language, t } = useLanguage()
  useMetaTags(staticPageSeo("/", language))
  const posts = getAllPosts(language)
  const recentPosts = posts.slice(0, 5)
  const series = getAllSeries(language)
  const tags = getAllTags(language)
  const { totalViews, allPageViews, isLoading } = usePageViews()

  const popularPosts = useMemo(() => {
    if (!allPageViews) return []
    const postsPrefix = language === "en" ? "/en/posts/" : "/posts/"
    return Object.entries(allPageViews)
      .filter(([path]) => path.startsWith(postsPrefix))
      .map(([path, views]) => {
        const slug = path.replace(postsPrefix, "").replace(/\/$/, "")
        const post = posts.find((p) => p.slug === slug)
        if (!post) return null
        return { slug, title: post.title, views }
      })
      .filter((p): p is NonNullable<typeof p> => p !== null)
      .sort((a, b) => b.views - a.views)
      .slice(0, 5)
  }, [allPageViews, language, posts])

  return (
    <PageContainer>
      <StructuredData data={websiteStructuredData()} />
      <StructuredData data={blogStructuredData(posts, language, SITE[language].description)} />
      {/* Hero */}
      <section className="mb-10 [overflow-wrap:anywhere]">
        <h1 className="dds-page-title mb-2">
          {SITE[language].slogan}
        </h1>
        <p className="text-muted-foreground">
          {SITE[language].intro}
        </p>
        <div className="flex gap-3 mt-4">
          <Button asChild>
            <AppLink to={localizePath("/posts", language)}>
              {t.home.viewPosts}
              <ArrowRight className="ml-2 size-4" />
            </AppLink>
          </Button>
          <Button asChild variant="outline">
            <AppLink to={localizePath("/about", language)}>{t.home.introduction}</AppLink>
          </Button>
        </div>
      </section>

      {/* Mini Stats */}
      <section className="mb-10">
        <p className="text-sm text-muted-foreground">
          <span className="text-foreground font-medium">{posts.length}</span> {t.home.statsPosts}
          {" · "}
          <span className="text-foreground font-medium">{series.length}</span> {t.home.statsSeries}
          {" · "}
          <span className="text-foreground font-medium">{tags.length}</span> {t.home.statsTags}
          {(isLoading || totalViews != null) && (
            <>
              {" · "}
              {isLoading ? <Skeleton className="inline-block h-3 w-10 align-middle" />
                : <span className="text-foreground font-medium">{totalViews?.toLocaleString()}</span>} {t.home.statsViews}
            </>
          )}
        </p>
      </section>

      {/* Recent Posts */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="dds-section-label">
            {t.common.recentPosts}
          </h2>
          {posts.length > 5 && (
            <AppLink
              to={localizePath("/posts", language)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
            >
              {t.common.viewAll}
              <ArrowRight className="size-3" />
            </AppLink>
          )}
        </div>
        <PostList posts={recentPosts} />
      </section>

      <ReadingGuides posts={posts} />

      {/* Popular Posts Top 5 */}
      {(isLoading || popularPosts.length > 0) && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="dds-section-label">
              {t.home.popularPosts}
            </h2>
            <AppLink
              to={localizePath("/analytics", language)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
            >
              {t.common.viewAll}
              <ArrowRight className="size-3" />
            </AppLink>
          </div>
          {isLoading && <SkeletonGroup label={t.common.viewsLoading}>
            <SkeletonRows count={5} className="space-y-1" />
          </SkeletonGroup>}
          <div className="space-y-1">
            {popularPosts.map((post, i) => (
              <AppLink
                key={post.slug}
                to={postPath(post.slug, language)}
                className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-accent/50 transition-colors"
              >
                <span className="text-xs font-medium text-muted-foreground w-5 text-right tabular-nums">
                  {i + 1}
                </span>
                <span className="text-sm flex-1 truncate">{post.title}</span>
                <span className="text-xs text-muted-foreground tabular-nums flex items-center gap-1">
                  <Eye className="size-3" />
                  {post.views.toLocaleString()}
                </span>
              </AppLink>
            ))}
          </div>
        </section>
      )}
    </PageContainer>
  )
}
