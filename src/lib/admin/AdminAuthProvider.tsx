import { useEffect, useState, type ReactNode } from "react"
import { AdminAuthContext, type AdminStatus } from "./auth-context"
import { githubCliWriter, localWriter, writerRequest, writerSignedIn } from "./writer"

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AdminStatus>("checking")
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutBlocked, setLogoutBlocked] = useState(false)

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
    if (status !== "owner" || loggingOut || logoutBlocked) return
    setLoggingOut(true)
    try {
      await writerRequest("logout", {})
      setStatus("anonymous")
      if (location.pathname.startsWith("/admin")) window.location.replace("/admin/")
    } finally {
      setLoggingOut(false)
    }
  }

  const isAdmin = localWriter ? writerSignedIn : status === "owner"
  return <AdminAuthContext.Provider value={{ status, isAdmin, logout, loggingOut, logoutBlocked, setLogoutBlocked }}>
    {children}
  </AdminAuthContext.Provider>
}
