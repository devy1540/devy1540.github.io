import { useLayoutEffect, useRef } from "react"
import { isViewTransitionEnabled } from "@/hooks/useViewTransitionEnabled"
import { useLocation } from "react-router-dom"
import { AppLink } from "@/components/AppLink"
import { ArrowRight, Check, ChevronDown, Mail, Phone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PageContainer } from "@/components/PageContainer"
import { Github, Linkedin } from "@/components/about/SocialIcons"
import { ProjectSketch } from "@/components/about/ProjectSketch"
import { DocumentPreview } from "@/components/about/DocumentPreview"
import { getContributions } from "@/data/contributions"
import { getResumeData } from "@/data/resume-i18n"
import { categories, filterStudies, readCategories, type Category, type Study } from "@/data/portfolio"
import { useCollectionFilters } from "@/hooks/useCollectionFilters"
import { useMetaTags } from "@/hooks/useMetaTags"
import { useLanguage } from "@/i18n"
import { localizePath } from "@/lib/i18n-routing"
import { staticPageSeo } from "@/lib/page-seo"
import { renderBold } from "@/lib/utils"
import photo from "@/assets/resume-photo.jpg"

const headings = "text-[21px] font-bold tracking-tight"
const topics: Record<Category | "all", [string, string]> = {
  all: ["전체", "All"], ai: ["AI", "AI"], backend: ["백엔드", "Backend"],
  product: ["제품", "Product"], infra: ["인프라", "Infrastructure"],
}

function Profile() {
  const { language } = useLanguage()
  const { profile, companies } = getResumeData(language)
  const phone = profile.phone.replace(/^0/, "+82 ").replace(/-/g, " ")
  return (
    <div>
      <div className="grid grid-cols-[60px_1fr] items-center gap-x-3 gap-y-1 @min-[28rem]/about:grid-cols-[84px_1fr] @min-[28rem]/about:gap-x-5">
        <img src={photo} alt="" width="84" height="84" className="row-span-2 size-[60px] rounded-full object-cover object-[50%_34%] @min-[28rem]/about:row-span-3 @min-[28rem]/about:size-[84px]" />
        <h1 className="text-2xl font-bold tracking-tight @min-[28rem]/about:text-3xl">{profile.name}</h1>
        <p className="text-[13px] leading-snug text-foreground/85 @min-[28rem]/about:text-base">{companies[0]?.role}</p>
        <div className="col-span-2 mt-1 flex flex-wrap gap-x-3 gap-y-2 text-xs text-muted-foreground @min-[28rem]/about:col-span-1 @min-[28rem]/about:mt-0 @min-[28rem]/about:text-[13px]">
          <a href={"mailto:" + profile.email} className="inline-flex items-center gap-1.5 hover:underline"><Mail className="size-3.5" />{profile.email}</a>
          <a href={"tel:" + phone.replace(/ /g, "")} className="inline-flex items-center gap-1.5 hover:underline"><Phone className="size-3.5" />{language === "ko" ? profile.phone : phone}</a>
        </div>
      </div>
      <p className="mb-3.5 mt-[18px] whitespace-pre-line text-sm leading-relaxed text-foreground/85 @min-[36rem]/about:text-[15px] @min-[36rem]/about:leading-[1.75]">{profile.introduction}</p>
      <div className="grid grid-cols-2 gap-2 @min-[21rem]/about:flex @min-[21rem]/about:flex-wrap">
        <DocumentPreview type="resume" />
        <DocumentPreview type="portfolio" />
        {([["GitHub", Github, profile.github], ["LinkedIn", Linkedin, profile.linkedin]] as const).map(([title, Icon, url]) =>
          <Button key={title} asChild size="sm" variant="outline" className="text-[13px]">
            <a href={url} target="_blank" rel="noopener noreferrer" aria-label={title}>
              <Icon className="size-4" /><span className="@min-[21rem]/about:hidden @min-[32rem]/about:inline">{title}</span>
            </a>
          </Button>)}
      </div>
    </div>
  )
}

function Career() {
  const { language } = useLanguage()
  const ko = language === "ko"
  const { companies } = getResumeData(language)
  const contributions = getContributions(language)
  return (
    <section className="mb-6">
      <h2 className={headings}>{ko ? "경력" : "Experience"}</h2>
      <div className="mt-2">
        {companies.map(company => (
          <details key={company.id} open={company.id === "day1"} className="about-disclosure group relative py-2 pl-5 before:absolute before:top-[16px] before:left-px before:size-2 before:rounded-full before:bg-foreground/25 first:before:bg-foreground first:after:absolute first:after:top-7 first:after:-bottom-3 first:after:left-[4.5px] first:after:border-l">
            <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-2 gap-y-0.5 [&::-webkit-details-marker]:hidden @min-[21rem]/about:grid-cols-[1fr_auto_auto]">
              <strong className="font-semibold group-hover:underline">{company.name}</strong>
              <span className="row-start-3 text-xs text-muted-foreground tabular-nums @min-[21rem]/about:row-start-auto @min-[28rem]/about:text-[13px]">{company.period}</span>
              <ChevronDown aria-hidden="true" className="size-4 text-muted-foreground group-open:rotate-180" />
              <span className="col-span-full text-[13px] text-muted-foreground @min-[28rem]/about:text-sm">{company.role}</span>
              <span className="col-span-full mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/85">{renderBold(company.product)}</span>
              <span className="col-span-full text-sm leading-relaxed text-foreground/85">{company.description}</span>
            </summary>
            <dl className="mt-4 divide-y border-y text-sm">
              {contributions[company.id].map(row => (
                <div key={row.title} className="grid gap-x-3.5 gap-y-1 py-3 @min-[32rem]/about:grid-cols-[110px_minmax(0,1fr)]">
                  <dt className="font-semibold">{row.title}</dt>
                  <dd className="min-w-0 leading-relaxed text-foreground/85">
                    <p>{renderBold(row.description)}</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      {row.links.map(link => (
                        <AppLink key={link.slug} to={localizePath("/about/projects/" + link.slug, language)}
                          className="inline-flex items-center gap-1 text-[13px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline pointer-coarse:min-h-11">
                          {link.label}<ArrowRight className="size-3.5" aria-hidden="true" />
                        </AppLink>
                      ))}
                    </div>
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </div>
    </section>
  )
}

function ProjectList({ items, selected = [] }: { items: Study[]; selected?: Category[] }) {
  const { language } = useLanguage()
  const { hash } = useLocation()
  return (
    <div className="divide-y">
      {items.map(item => (
        <AppLink key={item.slug} to={localizePath("/about/projects/" + item.slug, language)} state={{ aboutHash: hash }}
          className="group grid grid-cols-[minmax(0,1fr)_66px] gap-x-2.5 py-[18px] @min-[21rem]/about:grid-cols-[minmax(0,1fr)_78px] @min-[30rem]/about:grid-cols-[minmax(0,1fr)_112px] @min-[30rem]/about:gap-x-4 @min-[39rem]/about:grid-cols-[minmax(0,1fr)_142px] @min-[39rem]/about:gap-x-5">
          <p className="col-span-full text-xs leading-relaxed text-muted-foreground @min-[30rem]/about:col-span-1">
            <span className="font-medium text-foreground/85">{item.company}</span> · {item.story.title} · <span className="whitespace-nowrap">{item.period}</span>
          </p>
          <h3 className="col-start-1 my-1 text-base font-semibold leading-snug tracking-tight underline-offset-4 group-hover:underline @min-[30rem]/about:text-[17.5px]">{item.story.question}</h3>
          <p className="col-span-full text-[13px] leading-relaxed text-muted-foreground @min-[21rem]/about:col-span-1 @min-[30rem]/about:text-sm">{renderBold(item.story.summary)}</p>
          <div className="col-span-full mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs @min-[30rem]/about:col-span-1">
            <div className="flex flex-wrap gap-1.5">
              {item.tech.map(t => <span className="rounded-full bg-muted px-2 py-0.5" key={t}>{t}</span>)}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 border-l pl-2.5 text-muted-foreground">
              {item.categories.map((key, index) => (
                <span key={key}>
                  {index > 0 && <span className="mr-1.5">·</span>}
                  <span className={selected.includes(key) ? "font-semibold text-foreground" : undefined}>{topics[key][language === "ko" ? 0 : 1]}</span>
                </span>
              ))}
            </div>
          </div>
          <ProjectSketch slug={item.slug} />
        </AppLink>
      ))}
    </div>
  )
}

// Keep the remaining historical articles reachable without repeating the company lists.
function ProjectArchive() {
  const { language } = useLanguage()
  const { studies, projects } = getResumeData(language)
  const rows = Object.values(getContributions(language)).flat()
  const linked = new Set([...studies.map(item => item.slug), ...rows.flatMap(row => row.links.map(link => link.slug))])
  const archive = projects.filter(project => !linked.has(project.slug))
  if (!archive.length) return null
  return (
    <details className="about-disclosure group mt-3 border-t pt-4 text-sm text-muted-foreground">
      <summary className="flex cursor-pointer list-none items-center justify-between hover:text-foreground [&::-webkit-details-marker]:hidden">
        {language === "ko" ? "기존 프로젝트 기록" : "Project archive"}
        <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" />
      </summary>
      <div className="mt-2 grid gap-1">
        {archive.map(project => (
          <AppLink key={project.slug} className="py-1.5 hover:text-foreground hover:underline" to={localizePath("/about/projects/" + project.slug, language)}>
            {project.company} · {project.name}
          </AppLink>
        ))}
      </div>
    </details>
  )
}

function Portfolio() {
  const { language } = useLanguage()
  const ko = language === "ko"
  const [params, setParams] = useCollectionFilters()
  const { studies } = getResumeData(language)
  const selected = readCategories(params)
  const items = filterStudies(studies, selected)
  const count = ko ? items.length + "개" : String(items.length)
  const hint = selected.length > 1
    ? (ko ? "선택한 분야 중 하나 이상 포함" : "Matches any selected field")
    : (ko ? "복수 선택 가능" : "Select one or more")

  function toggle(key: Category | "all") {
    const next = new URLSearchParams({ tab: "portfolio" })
    if (key !== "all") {
      for (const field of categories) {
        if (selected.includes(field) !== (key === field)) next.append("category", field)
      }
    }
    setParams(next, { preventScrollReset: true })
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className={headings}>{ko ? "프로젝트" : "Projects"}</h2>
        <span className="text-sm text-muted-foreground" role="status">
          {selected.length
            ? (ko ? "전체 " + studies.length + "개 중 " + count : count + " of " + studies.length + " cases")
            : count + (ko ? " 사례" : " cases")}
        </span>
      </div>
      <div role="group" aria-label={ko ? "프로젝트 분야" : "Project fields"} className="mt-3 flex flex-wrap items-center gap-1.5 @min-[30rem]/about:gap-2">
        {(["all", ...categories] as const).map(key => {
          const active = key === "all" ? !selected.length : selected.includes(key)
          return (
            <button key={key} aria-pressed={active} onClick={() => toggle(key)}
              className="inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground motion-reduce:transition-none pointer-coarse:min-h-11 @min-[30rem]/about:px-3 @min-[30rem]/about:text-[13px]">
              {active && key !== "all" && <Check aria-hidden="true" className="size-3.5" />}
              {topics[key][ko ? 0 : 1]}
            </button>
          )
        })}
        <span className="basis-full text-xs text-muted-foreground @min-[30rem]/about:ml-1 @min-[30rem]/about:basis-auto">{hint}</span>
      </div>
      <ProjectList items={items} selected={selected} />
      {selected.length === 0 && <ProjectArchive />}
    </section>
  )
}

function Skills() {
  const { language } = useLanguage()
  const { skills, certifications } = getResumeData(language)
  return (
    <section>
      <h2 className={headings}>{language === "ko" ? "주요 기술" : "Skills"}</h2>
      <dl className="mt-[17px] mb-[34px] grid gap-4 text-sm @min-[541px]/about:gap-3.5">
        {Object.entries(skills).map(([label, list]) => (
          <div key={label} className="grid items-baseline gap-x-2.5 gap-y-1.5 @min-[541px]/about:grid-cols-[128px_minmax(0,1fr)] @min-[681px]/about:grid-cols-[135px_minmax(0,1fr)]">
            <dt className="font-semibold tracking-tight @min-[681px]/about:text-[14.5px]">{label}</dt>
            <dd className="flex flex-wrap gap-[5px] @min-[681px]/about:gap-1.5">
              {list.map(name => (
                <span key={name} className="rounded-md bg-muted px-2 py-[3px] text-[12.5px] leading-[19px] font-medium whitespace-nowrap text-foreground/80 @min-[541px]/about:text-[13px] @min-[681px]/about:px-[9px]">
                  {name}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <h2 className={headings}>{language === "ko" ? "자격증" : "Certifications"}</h2>
      <ul className="mt-1.5 divide-y text-[13px] leading-normal text-muted-foreground">
        {certifications.map(({ name, issuer, year }) => (
          <li key={name} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 py-3 @min-[681px]/about:grid-cols-[minmax(0,1fr)_30%_58px] @min-[681px]/about:gap-x-4 @min-[681px]/about:py-[13px]">
            <strong className="col-span-full text-sm font-medium text-foreground @min-[366px]/about:col-span-1 @min-[541px]/about:text-[14.5px]">{name}</strong>
            <span className="col-start-1 row-start-2 @min-[681px]/about:col-start-2 @min-[681px]/about:row-start-1">{issuer}</span>
            <time dateTime={year} className="col-start-2 row-start-2 text-right whitespace-nowrap tabular-nums @min-[366px]/about:row-start-1 @min-[681px]/about:col-start-3">
              {year}{language === "ko" && "년"}
            </time>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function AboutPage() {
  const { language } = useLanguage()
  const ko = language === "ko"
  const { studies } = getResumeData(language)
  const featured = studies.slice(0, 3)
  const [params, setParams] = useCollectionFilters()
  const tab = params.get("tab") || "intro"
  const panel = useRef<HTMLDivElement>(null)
  const previousTab = useRef(tab)

  function change(key: string) {
    if (key === tab) return
    setParams(key === "intro" ? {} : { tab: key }, {
      viewTransition: isViewTransitionEnabled(),
      preventScrollReset: true,
    })
  }

  useLayoutEffect(() => {
    const changed = previousTab.current !== tab
    previousTab.current = tab
    if (!changed || isViewTransitionEnabled() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const fade = panel.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" })
    return () => fade?.cancel()
  }, [tab])

  useMetaTags(staticPageSeo("/about/", language))
  return (
    <PageContainer variant="wide" className="@container/about break-keep [overflow-wrap:anywhere]">
      <div className="about-header">
        <Profile />
        <nav id="about-tabs" aria-label={ko ? "소개 항목" : "About sections"} className="mt-5 mb-6 flex gap-5 border-b text-sm @min-[28rem]/about:gap-7 @min-[28rem]/about:text-[15px]">
          {([["intro", ko ? "소개" : "About"], ["portfolio", ko ? "포트폴리오" : "Portfolio"], ["skills", ko ? "기술·자격" : "Skills"]] as const).map(([key, label]) =>
            <button key={key} aria-pressed={tab === key} onClick={() => change(key)}
              className="relative -mb-px flex cursor-pointer items-center gap-1.5 border-b-2 border-transparent py-3 font-medium text-muted-foreground hover:text-foreground aria-pressed:font-semibold aria-pressed:text-foreground">
              {label}{key === "portfolio" && <span className="rounded-full bg-muted px-1.5 py-px text-[11px]">{studies.length}</span>}
              {tab === key && <span aria-hidden="true" className="about-indicator absolute inset-x-0 -bottom-0.5 h-0.5 bg-primary" />}
            </button>)}
        </nav>
      </div>
      <div ref={panel} className="about-panel">
        <div hidden={tab !== "portfolio"}><Portfolio /></div>
        {tab === "portfolio" ? null : tab === "skills" ? <Skills /> : (
          <>
            <Career />
            <section>
              <div className="flex items-center justify-between">
                <h2 className={headings}>{ko ? "대표 프로젝트" : "Featured projects"}</h2>
                <button className="flex cursor-pointer items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground" onClick={() => change("portfolio")}>
                  {ko ? "전체 보기" : "View all"}<ArrowRight className="size-3.5" />
                </button>
              </div>
              <ProjectList items={featured} />
            </section>
          </>
        )}
      </div>
    </PageContainer>
  )
}
