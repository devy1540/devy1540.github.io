import { lazy, Suspense, useEffect } from "react"
import { useParams } from "react-router-dom"
import { AppLink } from "@/components/AppLink"
import { PostMarkdown } from "@/components/PostMarkdown"
import { editPath, localPublications, localWriter } from "@/lib/admin/writer"
import { useAdminAuth } from "@/lib/admin/useAdminAuth"
import { getPostBySlug, getAdjacentPosts, getAllPosts } from "@/lib/posts"
import { selectRelatedPosts } from "@/lib/related-posts"
import { usePostContent } from "@/hooks/usePostData"
import { getReadingMinutes } from "@/lib/reading-time"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Skeleton, SkeletonGroup, SkeletonLines } from "@/components/ui/skeleton"
import { PageContainer } from "@/components/PageContainer"
import { TableOfContents } from "@/components/TableOfContents"
import { Comments } from "@/components/Comments"
import { SeriesNavigator } from "@/components/SeriesNavigator"
import { RelatedPosts } from "@/components/RelatedPosts"
import { AlertCircle, ArrowLeft, ArrowRight, Clock, Eye, PenLine } from "lucide-react"
import { postSeo } from "@/lib/post-seo"
import { useMetaTags } from "@/hooks/useMetaTags"
import { usePageViews } from "@/hooks/usePageViews"
import { analytics } from "@/lib/analytics"
import { useLanguage } from "@/i18n"
import { localizePath, postPath, setStoredLanguage } from "@/lib/i18n-routing"
import { StructuredData } from "@/components/StructuredData"
import { postStructuredData } from "@/lib/structured-data"

const DeleteButton = lazy(() => import("@/components/editor/DeleteButton").then(m => ({ default: m.DeleteButton })))

export function PostPage() {
  const { slug } = useParams<{ slug: string }>()
  const { language, t } = useLanguage()
  const { isAdmin, status } = useAdminAuth()
  const localId = localWriter && slug ? localPublications.get(postPath(slug, language)) : undefined
  const body = usePostContent(slug, language)
  const post = slug ? getPostBySlug(slug, language) : undefined
  const fallbackPost = !post && slug && language === "en" ? getPostBySlug(slug, "ko") : undefined
  const { prev, next } = slug && post ? getAdjacentPosts(slug, language) : { prev: null, next: null }
  const relatedPosts = post ? selectRelatedPosts(post, getAllPosts(language), [prev?.slug, next?.slug].filter((slug): slug is string => !!slug)) : []
  const { getPostViews, isLoading } = usePageViews()
  const views = slug ? getPostViews(slug, language) : null
  const availableLanguages = post?.availableLanguages ?? fallbackPost?.availableLanguages ?? []

  const isDraft = post?.draft ?? false
  const isScheduled = !!(post?.publishDate && post.publishDate > new Date().toISOString().split("T")[0]!)

  useMetaTags({
    ...(post ? postSeo(post) : {
      title: fallbackPost ? t.post.translationUnavailableTitle : undefined,
      description: fallbackPost ? t.post.translationUnavailableDescription : undefined,
      url: slug ? postPath(slug, language) : undefined,
    }),
    noindex: !post || isDraft || isScheduled || Boolean(localId),
  })

  useEffect(() => {
    if (post && slug) {
      analytics.viewPost(post.title, slug)
    }
  }, [slug]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!post && fallbackPost && slug) {
    return (
      <PageContainer className="py-16">
        <Button asChild variant="ghost" size="sm" className="mb-6 -ml-3">
          <AppLink to={localizePath("/posts", language)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t.post.backToList}
          </AppLink>
        </Button>

        <Alert>
          <AlertCircle className="size-4" />
          <AlertDescription className="space-y-4">
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                {t.post.translationUnavailableTitle}
              </h1>
              <p className="mt-1 text-sm">
                {t.post.translationUnavailableDescription}
              </p>
            </div>
            <Button asChild size="sm">
              <AppLink to={postPath(slug, "ko")}>
                {t.post.readKoreanPost}
              </AppLink>
            </Button>
          </AlertDescription>
        </Alert>
      </PageContainer>
    )
  }

  if (!post) {
    return (
      <PageContainer className="text-center py-20">
        <h1 className="text-2xl font-bold mb-4">{t.post.notFound}</h1>
        <Button asChild variant="ghost">
          <AppLink to={localizePath("/", language)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t.post.backToHome}
          </AppLink>
        </Button>
      </PageContainer>
    )
  }

  return (
    <div className="post-page-layout relative">
      {body.loaded && !isDraft && !isScheduled && <StructuredData data={postStructuredData(post)} />}
      <PageContainer as="article" variant="article" className="post-article-centered min-w-0">
        <div className="mb-6 flex items-center justify-between">
          <Button asChild variant="ghost" size="sm" className="-ml-3">
            <AppLink to={localizePath("/posts", language)}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t.post.backToList}
            </AppLink>
          </Button>
          {status === "checking" && !isAdmin && !isDraft && !isScheduled && (
            <div className="admin-menu-skeleton flex gap-1" aria-hidden="true">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-8 w-8 sm:w-16" />
            </div>
          )}
          {isAdmin && !isDraft && !isScheduled && (
            <div className="flex items-center gap-1">
              <Button asChild variant="outline" size="sm">
                <AppLink to={editPath(post)}><PenLine />{t.post.editPost}</AppLink>
              </Button>
              <Suspense fallback={<Skeleton className="h-8 w-8 sm:w-16" />}>
                <DeleteButton key={postPath(post.slug, post.language)} kind="post" post={post} />
              </Suspense>
            </div>
          )}
        </div>

        <header className="mb-8">
          {localId && (
            <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              로컬 발행본 · 이 컴퓨터에서만 보입니다
            </div>
          )}
          {import.meta.env.DEV && isDraft && (
            <Alert variant="destructive" className="mb-3">
              <AlertCircle className="size-4" />
              <AlertDescription>{t.post.draftBanner}</AlertDescription>
            </Alert>
          )}
          {import.meta.env.DEV && isScheduled && (
            <Alert className="mb-3 border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
              <Clock className="size-4" />
              <AlertDescription>{t.post.scheduledBanner(post!.publishDate!)}</AlertDescription>
            </Alert>
          )}
          <h1 className="text-3xl font-bold tracking-tight mb-3">
            {post.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <time dateTime={post.date}>{post.date}</time>
            {post.updated && post.updated !== post.date && (
              <>
                <span aria-hidden>·</span>
                <time dateTime={post.updated}>{t.post.updatedAt(post.updated)}</time>
              </>
            )}
            <span aria-hidden>·</span>
            <span>{t.post.readingTime(post.readingMinutes ?? getReadingMinutes(post.content))}</span>
            <span aria-hidden>·</span>
            <span className="flex items-center gap-1">
              <Eye className="size-3" />
              {isLoading ? <Skeleton className="h-3 w-8" /> : <span>{views == null ? "—" : views.toLocaleString()}</span>} {t.post.views}
            </span>
          </div>
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {post.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
          {availableLanguages.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 mt-4">
              <span className="text-xs font-medium text-muted-foreground">
                {t.post.translation}
              </span>
              {availableLanguages.map((availableLanguage) => (
                <Button
                  key={availableLanguage}
                  asChild
                  size="sm"
                  variant={availableLanguage === language ? "default" : "outline"}
                  className="h-8"
                >
                  <AppLink
                    to={postPath(post.slug, availableLanguage)}
                    onClick={() => setStoredLanguage(availableLanguage)}
                  >
                    {availableLanguage === "ko" ? t.post.languageKo : t.post.languageEn}
                  </AppLink>
                </Button>
              ))}
            </div>
          )}
        </header>

        <Separator className="mb-8" />

        {post.series && (
          <SeriesNavigator series={post.series} currentSlug={post.slug} language={language} />
        )}

        {body.error ? (
          <div className="not-prose rounded-lg border p-6" role="alert">
            <p>{t.common.postLoadError}</p>
            <Button className="mt-3" onClick={() => window.location.reload()}>{t.common.retry}</Button>
          </div>
        ) : body.loaded ? <PostMarkdown content={post.content} language={language} /> : (
          <SkeletonGroup label={t.common.postLoading} className="space-y-6">
            <SkeletonLines />
            <Skeleton className="h-7 w-1/3" />
            <SkeletonLines count={5} />
          </SkeletonGroup>
        )}

        <RelatedPosts posts={relatedPosts} />

        {(prev || next) && (
          <>
            <Separator className="my-10" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {prev ? (
                <AppLink
                  to={postPath(prev.slug, prev.language)}
                  className="group flex flex-col gap-1 min-w-0 overflow-hidden"
                >
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <ArrowLeft className="size-3" />
                    {t.post.prevPost}
                  </span>
                  <span className="text-sm font-medium group-hover:text-foreground/80 transition-colors truncate">
                    {prev.title}
                  </span>
                </AppLink>
              ) : (
                <div />
              )}
              {next ? (
                <AppLink
                  to={postPath(next.slug, next.language)}
                  className="group flex flex-col items-end gap-1 min-w-0 overflow-hidden"
                >
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    {t.post.nextPost}
                    <ArrowRight className="size-3" />
                  </span>
                  <span className="text-sm font-medium group-hover:text-foreground/80 transition-colors truncate">
                    {next.title}
                  </span>
                </AppLink>
              ) : (
                <div />
              )}
            </div>
          </>
        )}

        {!localWriter && <Comments />}
      </PageContainer>

      <div className="post-toc-layer">
        {body.loaded && <TableOfContents key={`${language}:${slug}`} />}
      </div>
    </div>
  )
}
