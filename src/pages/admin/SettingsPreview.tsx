import { useState } from "react"
import { ArrowRight, Globe2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ko, en, type Language } from "@/i18n/translations"
import { homeMetadata, type SiteSettings } from "@/lib/site-settings"
import { SITE } from "@/lib/seo"

export type Section = "기본 정보" | "검색" | "링크 공유"

interface PreviewProps {
  settings: SiteSettings
  language: Language
  section: Section
  image: string
}

export function SettingsPreview({ settings, language, section, image }: PreviewProps) {
  const [slack, setSlack] = useState(false)
  const copy = settings[language]
  const t = language === "ko" ? ko : en
  const meta = homeMetadata(settings, language)
  const host = new URL(SITE.url).hostname
  const url = SITE.url + (language === "ko" ? "/" : "/en/")
  const thumbnail = <img src={image} alt={copy.imageAlt} className="aspect-[1200/630] w-full object-cover" />
  return <aside aria-label="실시간 미리보기" className="min-w-0 space-y-3 self-start [overflow-wrap:anywhere]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold">{section === "검색" ? "Google 검색 결과" : section === "링크 공유" ? "링크 공유" : "블로그 홈"} 미리보기</h2>
      {section === "링크 공유" && <div className="flex gap-1">
        {["카카오톡", "Slack"].map((app, i) => <Button key={app} size="xs" variant={slack === !!i ? "secondary" : "ghost"}
          aria-pressed={slack === !!i} onClick={() => setSlack(!!i)}>{app}</Button>)}
      </div>}
    </div>
    <div lang={language} className="overflow-hidden rounded-xl border bg-background shadow-sm">
      {section === "기본 정보" ? <>
        <div className="border-b px-5 py-3 font-bold">{settings.name}</div>
        <div className="space-y-3 px-5 py-8">
          <p className="text-2xl font-bold tracking-tight">{copy.slogan}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">{copy.intro}</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button asChild size="sm"><span>{t.home.viewPosts}<ArrowRight /></span></Button>
            <Button asChild size="sm" variant="outline"><span>{t.home.introduction}</span></Button>
          </div>
        </div>
      </> : section === "검색" ? <div className="space-y-2 p-5">
        <div className="flex items-center gap-3 text-sm">
          <Globe2 className="size-8 shrink-0 rounded-full bg-muted p-1.5" />
          <div>{settings.name}<p className="text-xs text-muted-foreground">{url}</p></div>
        </div>
        <p className="line-clamp-2 text-xl leading-snug text-blue-800 dark:text-blue-300">{meta.title} | {settings.name}</p>
        <p className="line-clamp-3 text-sm text-muted-foreground">{meta.description}</p>
      </div> : slack ? <div className="m-5 space-y-2 border-l-4 pl-4 text-sm">
        <p className="font-bold">{settings.name}</p>
        <p className="font-semibold text-blue-700 dark:text-blue-300">{meta.ogTitle}</p>
        <p className="line-clamp-4">{meta.ogDescription}</p>
        <div className="overflow-hidden rounded-lg border">{thumbnail}</div>
      </div> : <div className="bg-[#b5c9db] p-5">
        <div className="mx-auto max-w-xs overflow-hidden rounded-xl bg-white text-sm text-neutral-900">
          {thumbnail}
          <div className="space-y-1 border-t p-3">
            <p className="line-clamp-2 font-semibold">{meta.ogTitle}</p>
            <p className="line-clamp-2 text-neutral-600">{meta.ogDescription}</p>
            <p className="pt-1 text-xs text-neutral-500">{host}</p>
          </div>
        </div>
      </div>}
    </div>
    <p className="text-xs leading-relaxed text-muted-foreground">{section === "기본 정보"
      ? "홈 상단을 축소한 화면입니다." : "예상 화면입니다. 서비스에 따라 문구와 이미지가 다르게 표시될 수 있습니다."}</p>
  </aside>
}
