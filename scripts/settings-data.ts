import { settingsError, type SettingsSnapshot, type SiteSettings } from "../src/lib/site-settings.ts"
import { WriterError } from "./writer-data.ts"

export const settingsPath = "content/settings.json"
export const imageFile = "public/og-share.jpg"

export function parseSettings(raw: string): SiteSettings {
  const settings = JSON.parse(raw)
  const error = settingsError(settings)
  if (error) throw new WriterError(409, error)
  return settings
}

// Match Git's binary blob ID so a versioned image URL can be checked against the committed file.
async function blobId(bytes: Uint8Array) {
  const header = new TextEncoder().encode(`blob ${bytes.length}\0`)
  const data = new Uint8Array(header.length + bytes.length)
  data.set(header)
  data.set(bytes, header.length)
  const hash = await crypto.subtle.digest("SHA-1", data)
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("")
}

function jpegBytes(upload: string) {
  const invalid = new WriterError(400, "1200 × 630 JPEG 이미지를 다시 선택해 주세요.")
  if (typeof upload !== "string" || upload.length > 920000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(upload)) throw invalid
  let raw: string
  try { raw = atob(upload) } catch { throw invalid }
  if (!raw.startsWith("\xff\xd8") || !raw.endsWith("\xff\xd9")) throw invalid
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  const view = new DataView(bytes.buffer)
  // Canvas exports baseline or progressive JPEG. Read the frame before accepting scan data.
  let frame = false
  for (let i = 2; i + 4 < bytes.length && bytes[i] === 255;) {
    const marker = bytes[i + 1]
    const size = view.getUint16(i + 2)
    if (size < 2 || i + 2 + size >= bytes.length) throw invalid
    if (marker === 0xc0 || marker === 0xc2) {
      if (frame || size < 11 || view.getUint16(i + 5) !== 630 || view.getUint16(i + 7) !== 1200) throw invalid
      frame = true
    }
    if (marker === 0xda && frame) return bytes
    i += 2 + size
  }
  throw invalid
}

export async function prepareSettings(input: unknown, current: SettingsSnapshot): Promise<SettingsSnapshot> {
  const { version, settings, upload } = (input ?? {}) as SettingsSnapshot
  const error = settingsError(settings)
  if (error) throw new WriterError(400, error)
  if (version !== current.version || (settings.image && settings.image !== current.settings.image)) {
    throw new WriterError(409, "설정이 변경되었습니다. 새로고침 후 다시 확인해 주세요.")
  }
  const image = upload === undefined ? settings.image : await blobId(jpegBytes(upload))
  const next = { ...settings, image }
  if (JSON.stringify(next) === JSON.stringify(current.settings)) throw new WriterError(409, "이미 반영된 설정입니다.")
  const raw = serializeSettings(next)
  return { settings: next, version: await blobId(new TextEncoder().encode(raw)), upload: image ? upload ?? current.upload : undefined }
}

export const serializeSettings = (settings: SiteSettings) => JSON.stringify(settings, null, 2) + "\n"
