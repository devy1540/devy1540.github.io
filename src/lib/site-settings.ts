export const limits = {
  name: 48, slogan: 100, intro: 350, title: 120, description: 350,
  shareTitle: 120, shareDescription: 350, imageAlt: 200,
}

export const fieldLabels = {
  name: "블로그 이름", slogan: "슬로건", intro: "홈 소개 문구", title: "검색 제목", description: "검색 설명",
  shareTitle: "공유 제목", shareDescription: "공유 설명", imageAlt: "이미지 대체 텍스트",
}

export type HomeCopy = Record<Exclude<keyof typeof limits, "name">, string>
export interface SiteSettings {
  name: string
  image: string
  ko: HomeCopy
  en: HomeCopy
}

export interface SettingsSnapshot {
  settings: SiteSettings
  version: string
  upload?: string
}

export function imagePath(image: string) {
  return image ? `/og-share.jpg?v=${image}` : "/og-image.png?v=20260922-5"
}

export function homeMetadata(settings: SiteSettings, language: "ko" | "en") {
  const copy = settings[language]
  return {
    title: copy.title,
    description: copy.description,
    ogTitle: copy.shareTitle || settings.name,
    ogDescription: copy.shareDescription || copy.description,
  }
}

export function settingsError(value: unknown): string | undefined {
  const settings = value as Partial<SiteSettings> | null
  const line = (text: unknown, key: keyof typeof limits) =>
    typeof text === "string" && text.length <= limits[key] && text === text.trim() &&
    !/\p{Cc}/u.test(text) && (text.length > 0 || key === "shareTitle" || key === "shareDescription")
  if (!settings || !line(settings.name, "name")) return "블로그 이름을 확인해 주세요."
  if (Object.keys(settings).length !== 4 || typeof settings.image !== "string" || !/^(?:[a-f0-9]{40})?$/.test(settings.image)) {
    return "공유 이미지 또는 설정 형식을 확인해 주세요."
  }
  const keys = Object.keys(limits).filter(key => key !== "name") as (keyof HomeCopy)[]
  for (const lang of ["ko", "en"] as const) {
    const copy = settings[lang]
    const language = lang === "ko" ? "한국어" : "영어"
    if (!copy || Object.keys(copy).length !== keys.length) return `${language} 설정 형식을 확인해 주세요.`
    const invalid = keys.find(key => !line(copy[key], key))
    if (invalid) {
      return `${language} ‘${fieldLabels[invalid]}’ 입력값을 확인해 주세요. 앞뒤 공백과 줄바꿈은 사용할 수 없습니다.`
    }
  }
}
