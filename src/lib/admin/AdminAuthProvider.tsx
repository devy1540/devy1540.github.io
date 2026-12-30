import { useEffect, useState, type ReactNode } from "react"
import { AdminAuthContext, type AdminStatus } from "./auth-context"
import { githubCliWriter, localWriter, writerRequest, writerSignedIn } from "./writer"

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AdminStatus>("checking")

  useEffect(() => {
    if (localWriter) return
    let active = true
    // 일반 독자는 세션 확인 요청 없이 글을 읽는다. 쿠키 표시는 권한 판정에 사용하지 않는다.
    const check = async () => {
      try {
        if (!githubCliWriter && !location.pathname.startsWith("/admin") && !document.cookie.includes("devy_signed_in=")) {
          setStatus("anonymous")
          return
        }
        const { authenticated } = await writerRequest<{ authenticated: boolean }>("session")
        if (active) setStatus(authenticated === true ? "owner" : "anonymous")
      } catch {
        if (active) setStatus("unavailable")
      }
    }
    void check()
    return () => { active = false }
  }, [])

  async function logout() {
    await writerRequest("logout", {})
    window.location.replace("/admin/")
  }

  const isAdmin = localWriter ? writerSignedIn : status === "owner"
  return <AdminAuthContext.Provider value={{ status, isAdmin, logout }}>{children}</AdminAuthContext.Provider>
}
