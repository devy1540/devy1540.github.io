import { useCallback, useEffect, useState } from "react"
import { useBeforeUnload, useBlocker } from "react-router-dom"
import { ArrowLeft, RotateCcw, Upload } from "lucide-react"
import { AppLink } from "@/components/AppLink"
import { PageContainer } from "@/components/PageContainer"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import type { Language } from "@/i18n"
import { useAdminAuth, useLogoutGuard } from "@/lib/admin/useAdminAuth"
import { applyLocalSettings, githubCliWriter, localWriter, readSettings, saveSettings } from "@/lib/admin/writer"
import { prepareShareImage } from "@/lib/admin/share-image"
import { fieldLabels, imagePath, limits, settingsError, type HomeCopy, type SettingsSnapshot } from "@/lib/site-settings"
import { SITE } from "@/lib/seo"
import type { Publication } from "@/types/writer"
import { PublicationStatus } from "./PublicationStatus"
import { SettingsPreview, type Section } from "./SettingsPreview"
import { writerError } from "./WriterDraft"

export function BlogSettings() {
  const [data, setData] = useState<SettingsSnapshot | string>()
  useEffect(() => {
    let active = true
    readSettings().then(result => {
      if (active) setData(result)
    }).catch(error => {
      if (active) setData(writerError(error, "설정을 불러오지 못했습니다.").error)
    })
    return () => { active = false }
  }, [])
  return <PageContainer className="@container">
    <AppLink className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" to="/admin/">
      <ArrowLeft className="size-4" />내 글로 돌아가기
    </AppLink>
    {typeof data === "string" ? <p role="alert">{data}</p> : data ? <SettingsEditor initial={data} /> : <p role="status">설정을 불러오는 중…</p>}
  </PageContainer>
}

function SettingsEditor({ initial }: { initial: SettingsSnapshot }) {
  const [base, setBase] = useState(initial)
  const [settings, setSettings] = useState(initial.settings)
  const [upload, setUpload] = useState<string>()
  const [language, setLanguage] = useState<Language>("ko")
  const [section, setSection] = useState<Section>("기본 정보")
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState("")
  const [publication, setPublication] = useState<Publication>()
  const copy = settings[language]
  const data = upload ?? (settings.image ? base.upload : undefined)
  const image = data ? "data:image/jpeg;base64," + data : (githubCliWriter ? SITE.url : "") + imagePath(settings.image)
  const dirty = !publication && (!!upload || JSON.stringify(settings) !== JSON.stringify(base.settings))
  const { loggingOut } = useAdminAuth()
  useLogoutGuard(dirty || busy)
  const validation = settingsError(settings)

  useBeforeUnload(useCallback(event => {
    if (dirty) event.preventDefault()
  }, [dirty]))
  useBlocker(() => dirty && !window.confirm("저장하지 않은 블로그 설정을 버리고 이동할까요?"))

  function field(key: keyof HomeCopy | "name", placeholder?: string) {
    const value = key === "name" ? settings.name : copy[key]
    const props = {
      value, placeholder, maxLength: limits[key], required: placeholder === undefined,
      "aria-label": fieldLabels[key],
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const text = event.target.value
        setError("")
        setSettings(key === "name" ? { ...settings, name: text } : { ...settings, [language]: { ...copy, [key]: text } })
      },
    }
    return <label className="block space-y-2">
      <span className="flex items-center justify-between gap-2 text-sm font-medium">
        <span>{fieldLabels[key]}{placeholder !== undefined && " (선택)"}</span>
        <span className="text-xs font-normal tabular-nums text-muted-foreground">{value.length} / {limits[key]}</span>
      </span>
      {limits[key] >= 200
        ? <textarea {...props} rows={key === "imageAlt" ? 2 : 4}
          className="block w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 leading-relaxed shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30" />
        : <Input {...props} />}
    </label>
  }

  async function selectImage(file: File) {
    setBusy(true)
    setError("")
    try {
      setUpload(await prepareShareImage(file))
    } catch (reason) {
      setError(writerError(reason, "이미지를 불러오지 못했습니다.").error)
    } finally {
      setBusy(false)
    }
  }

  async function submit() {
    if (busy || validation || !dirty) return
    setBusy(true)
    setError("")
    try {
      const result = await saveSettings({ settings, version: base.version, upload })
      if ("url" in result) setPublication(result)
      else {
        applyLocalSettings(result)
        setBase(result)
        setSettings(result.settings)
        setUpload(undefined)
      }
    } catch (reason) {
      setError(writerError(reason, "설정을 저장하지 못했습니다.").error)
    } finally {
      setBusy(false)
      setConfirm(false)
    }
  }

  return <>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-2xl font-bold tracking-tight">블로그 설정</h1>
      <div className="inline-flex rounded-lg bg-muted p-1" role="group" aria-label="편집 언어">
        {(["ko", "en"] as const).map(lang => <Button key={lang} size="sm" aria-pressed={language === lang}
          variant={language === lang ? "outline" : "ghost"} onClick={() => setLanguage(lang)}>
          {lang === "ko" ? "한국어" : "English"}
        </Button>)}
      </div>
    </div>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">블로그 이름과 이미지는 두 언어에 공통으로 적용됩니다. 다른 문구는 언어별로 수정해 주세요.</p>
    <div className="mt-6 mb-7 flex gap-5 border-b" role="group" aria-label="설정 항목">
      {(["기본 정보", "검색", "링크 공유"] as const).map(item =>
        <button key={item} aria-pressed={section === item} onClick={() => setSection(item)}
          className="-mb-px border-b-2 border-transparent px-1 py-3 text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:border-primary aria-pressed:text-foreground">
          {item}
        </button>)}
    </div>
    <div className="grid gap-8 @min-[740px]:grid-cols-2 @min-[900px]:gap-14">
      <fieldset className="min-w-0 space-y-5" disabled={busy || loggingOut || !!publication}>
        {section === "기본 정보" ? <>
          {field("name")}{field("slogan")}{field("intro")}
        </> : section === "검색" ? <>
          {field("title")}
          <p className="-mt-3 text-xs text-muted-foreground">검색 제목 뒤에 블로그 이름이 자동으로 붙습니다.</p>
          {field("description")}
        </> : <>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <label className="relative cursor-pointer focus-within:ring-2 focus-within:ring-ring">
                  <Upload />이미지 선택
                  <input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" aria-label="공유 이미지 선택"
                    onChange={event => {
                      const file = event.target.files?.[0]
                      event.target.value = ""
                      if (file) void selectImage(file)
                    }} />
                </label>
              </Button>
              {(upload || settings.image) && <Button size="sm" variant="ghost" onClick={() => {
                setUpload(undefined)
                setSettings({ ...settings, image: "" })
                setError("")
              }}>기본 이미지로 복원</Button>}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">PNG, JPEG, WebP · 최대 10MB<br />가운데를 기준으로 1200 × 630으로 자릅니다. 글 공유에도 적용됩니다.</p>
          </div>
          {field("imageAlt")}
          {field("shareTitle", settings.name)}
          {field("shareDescription", copy.description)}
          <p className="text-xs leading-relaxed text-muted-foreground">비워 두면 블로그 이름과 검색 설명을 사용합니다. 개별 글은 글 제목과 요약을 유지합니다.</p>
        </>}
      </fieldset>
      <SettingsPreview settings={settings} section={section} language={language} image={image} />
    </div>
    <div className="mt-8 flex flex-wrap items-center gap-3 border-t pt-5">
      <div className="mr-auto max-w-full text-sm text-muted-foreground">
        {publication ? <PublicationStatus publication={publication} />
          : error || validation ? <p role="alert" className="text-destructive">{error || validation}</p>
          : <p role="status">{dirty ? "저장하지 않은 변경사항이 있습니다." : base !== initial ? "이 컴퓨터에 저장했습니다." : localWriter ? "로컬에서만 적용됩니다." : "저장하면 공개 PR이 생성됩니다."}</p>}
      </div>
      {!publication && <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" disabled={!dirty || busy} onClick={() => {
          setSettings(base.settings)
          setUpload(undefined)
          setError("")
        }}><RotateCcw />변경 취소</Button>
        <Button disabled={!dirty || !!validation || busy} onClick={() => localWriter ? void submit() : setConfirm(true)}>
          {busy ? "처리 중…" : localWriter ? "로컬에 저장" : "변경사항 저장"}
        </Button>
      </div>}
    </div>
    <Dialog open={confirm} onOpenChange={open => { if (!busy) setConfirm(open) }}>
      <DialogContent showCloseButton={!busy}>
        <DialogHeader>
          <DialogTitle>블로그 설정을 공개할까요?</DialogTitle>
          <DialogDescription>두 언어의 설정과 변경한 이미지가 GitHub에 즉시 공개됩니다. 검사를 통과하고 PR 병합과 배포가 끝나면 블로그에 반영됩니다.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => setConfirm(false)}>취소</Button>
          <Button disabled={busy} onClick={() => void submit()}>{busy ? "요청 중…" : "GitHub에 공개"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>
}
