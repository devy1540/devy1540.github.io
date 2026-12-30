import { useCallback, useEffect, useRef, useState } from "react"
import { useBeforeUnload, useBlocker } from "react-router-dom"
import { useAppNavigate } from "@/hooks/useAppNavigate"
import { localWriter, saveDraft, WriterRequestError, type WriterDraft } from "@/lib/admin/writer"

type Edits = Partial<Pick<WriterDraft, "title" | "tags" | "markdown" | "slug" | "description">>
type SaveState = "new" | "dirty" | "saving" | "saved" | "copying" | ReturnType<typeof writerError>

export function writerError(reason: unknown, fallback: string) {
  const needsLogin = !localWriter && reason instanceof WriterRequestError && reason.status === 401
  return {
    needsLogin,
    error: needsLogin ? "로그인이 만료됐습니다. 새 탭에서 로그인한 뒤 이 화면에서 다시 시도해 주세요."
      : reason instanceof Error ? reason.message : fallback,
  }
}

export function useWriterDraft(initial: WriterDraft) {
  const navigate = useAppNavigate()
  const [draft, setDraft] = useState(initial)
  const [status, setStatus] = useState<SaveState>(initial.revision ? "saved" : "new")
  const latest = useRef(initial)
  const saved = useRef(initial)
  const pending = useRef<Promise<WriterDraft | null> | null>(null)

  const edit = useCallback((fields: Edits) => {
    latest.current = { ...latest.current, ...fields }
    setDraft(latest.current)
    setStatus(pending.current ? "saving" : "dirty")
  }, [])

  const save = useCallback(() => {
    if (pending.current) return pending.current
    if (latest.current === saved.current) return Promise.resolve(saved.current)

    async function flush() {
      setStatus("saving")
      try {
        // 저장 중 입력된 내용은 방금 받은 버전으로 이어서 저장한다.
        while (latest.current !== saved.current) {
          const snapshot = latest.current
          const revision = await saveDraft({ ...snapshot, revision: saved.current.revision })
          saved.current = { ...snapshot, revision }
          if (latest.current === snapshot) latest.current = saved.current
        }
        setDraft(saved.current)
        setStatus("saved")
        return saved.current
      } catch (error) {
        setStatus(writerError(error, "초안을 저장하지 못했습니다."))
        return null
      }
    }
    pending.current = flush().finally(() => { pending.current = null })
    return pending.current
  }, [])

  useEffect(() => {
    if (status !== "dirty") return
    const timer = window.setTimeout(save, 750)
    return () => window.clearTimeout(timer)
  }, [draft, save, status])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return
      event.preventDefault()
      if (status !== "copying" && !event.isComposing) void save()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [save, status])

  useBeforeUnload(useCallback(event => {
    if (latest.current === saved.current) return
    event.preventDefault()
    event.returnValue = true
  }, []))

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (latest.current === saved.current) return false
    if (currentLocation.pathname === nextLocation.pathname && currentLocation.search === nextLocation.search) return false
    if (typeof status === "object") return !window.confirm("저장하지 못한 변경사항을 버리고 이동할까요?")
    return true
  })
  useEffect(() => {
    if (blocker.state !== "blocked") return
    if (status === "saved") blocker.proceed()
    else if (status === "dirty") void save()
    else if (typeof status === "object") blocker.reset()
  }, [blocker, save, status])

  async function saveCopy() {
    const copy = { ...latest.current, id: crypto.randomUUID(), slug: "", revision: 0, publication: undefined, source: undefined }
    setStatus("copying")
    try {
      await saveDraft(copy)
      saved.current = latest.current
      await navigate(`/admin/write/?id=${copy.id}`, { replace: true })
    } catch (error) {
      setStatus(writerError(error, "사본을 저장하지 못했습니다."))
    }
  }

  return { draft, status, edit, save, saveCopy }
}
