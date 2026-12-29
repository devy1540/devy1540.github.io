import { useLocation } from "react-router-dom"
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Layers } from "lucide-react"
import { AppLink } from "@/components/AppLink"
import { PageContainer } from "@/components/PageContainer"
import { StructuredData } from "@/components/StructuredData"
import { TableOfContents } from "@/components/TableOfContents"
import { ScrollToTopButton } from "@/components/ScrollToTopButton"
import { CaseBlockView } from "@/components/case/CaseBlocks"
import { getCase, type CaseStudy } from "@/data/cases"
import { getResumeData } from "@/data/resume-i18n"
import { filterStudies, readCategories, type Study } from "@/data/portfolio"
import { readCollectionFilters } from "@/lib/collection-filters"
import { useIsHydrated } from "@/hooks/useHydratedSearchParams"
import { useLanguage } from "@/i18n"
import { getPostBySlug } from "@/lib/posts"
import { localizePath, postPath } from "@/lib/i18n-routing"
import { projectStructuredData } from "@/lib/structured-data"
import { renderBold } from "@/lib/utils"

function StudyBody({ detail }: { detail: CaseStudy }) {
  return (
    <div className="study-body space-y-14">
      <div className="space-y-3 leading-[1.85]">
        {detail.intro.map(line => <p key={line}>{renderBold(line)}</p>)}
      </div>
      {detail.parts.map((part, partIndex) => {
        const id = "part-" + (partIndex + 1)
        const Heading = part.title ? "h3" : "h2"
        return (
          <section key={id}>
            {part.title && <h2 id={id} className="mb-7 border-b pb-3 text-2xl font-bold tracking-tight">{part.title}</h2>}
            <div className="space-y-10">
              {part.sections.flatMap(section => section.points.map((point, i) => {
                const anchor = [id, section.kind, i + 1].join("-")
                return (
                  <section key={anchor} className="space-y-4">
                    <Heading id={anchor} data-toc-label={point.toc}
                      className="text-xl font-semibold leading-snug tracking-tight text-balance">{point.title}</Heading>
                    {point.blocks.map((block, j) => <CaseBlockView key={j} block={block} />)}
                  </section>
                )
              }))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

export function StudyArticle({ study }: { study: Study }) {
  const { language } = useLanguage()
  const ko = language === "ko"
  const { studies } = getResumeData(language)
  const { story } = study
  const { state } = useLocation()
  // The pre-rendered page cannot see the originating filter in history.state.
  const hydrated = useIsHydrated()
  const hash = hydrated && typeof state?.aboutHash === "string" && state.aboutHash.startsWith("#filters:") ? state.aboutHash : ""
  const selected = readCategories(readCollectionFilters("", hash))
  const sequence = filterStudies(studies, selected)
  const index = sequence.findIndex(item => item.slug === study.slug)
  const next = index >= 0 && sequence.length > 1 ? sequence[(index + 1) % sequence.length] : undefined
  const back = hash ? (ko ? "포트폴리오" : "Portfolio") : (ko ? "소개" : "About")
  const detail = getCase(study.slug, language)
  if (!detail) throw new Error("Missing case study: " + study.slug)
  const links = detail.relatedPosts?.flatMap(slug => getPostBySlug(slug, language) ?? []) ?? []
  return (
    <div className="post-page-layout relative" key={language + study.slug}>
      <StructuredData data={projectStructuredData(study, language)} />
      <PageContainer as="article" variant="article" className="post-article-centered @container/study min-w-0 break-keep [overflow-wrap:anywhere]">
        <AppLink className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground" to={localizePath("/about", language) + hash}>
          <ArrowLeft className="size-4" />{back}
        </AppLink>
        <header className="mb-6">
          <p className="text-sm text-muted-foreground">{study.company} · {story.title} · {detail.period}</p>
          <h1 className="mt-2 mb-3 text-2xl font-bold leading-snug tracking-tight text-balance @min-[30rem]/study:text-3xl">{story.question}</h1>
          <div className="flex flex-wrap gap-1.5">
            {detail.tech.map(tag => <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-xs">{tag}</span>)}
          </div>
          <p className="mt-6 border-l-[3px] border-primary py-1 pl-4 font-medium leading-relaxed">{renderBold(story.summary)}</p>
        </header>
        <StudyBody detail={detail} />
        <footer className="study-reading mt-12 grid gap-5 border-t pt-7 text-sm [&_a]:flex [&_a]:items-center [&_a]:gap-3 [&_a:hover]:underline [&_svg]:size-4 [&_svg]:shrink-0">
          <h2 className="text-lg font-semibold">{ko ? "이어서 읽기" : "Further reading"}</h2>
          <ScrollToTopButton inStudy />
          {links.map(post => <AppLink key={post.slug} to={postPath(post.slug, language)}>
            <BookOpen />{post.title}<ArrowRight className="ml-auto" />
          </AppLink>)}
          {detail.relatedLinks?.map(link => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">
            <BookOpen />{link.title}<ArrowUpRight className="ml-auto" />
          </a>)}
          {next && <AppLink to={localizePath("/about/projects/" + next.slug, language)} state={{ aboutHash: hash }}>
            <Layers />{ko ? "다음 사례" : "Next case"} · {next.story.title}<ArrowRight className="ml-auto" />
          </AppLink>}
        </footer>
      </PageContainer>
      <div className="post-toc-layer">
        <TableOfContents containerSelector=".study-body" />
      </div>
    </div>
  )
}
