import { createContext, useContext, useLayoutEffect } from "react"

export type AdminStatus = "checking" | "anonymous" | "owner" | "unavailable"

interface AdminAuthValue {
  isAdmin: boolean
  status: AdminStatus
  logout: () => Promise<void>
  loggingOut: boolean
  logoutBlocked: boolean
  setLogoutBlocked: (blocked: boolean) => void
}

export const AdminAuthContext = createContext<AdminAuthValue | null>(null)

export function useAdminAuth() {
  const context = useContext(AdminAuthContext)
  if (!context) throw new Error("useAdminAuth must be used within an AdminAuthProvider")
  return context
}

export function useLogoutGuard(blocked: boolean) {
  const { setLogoutBlocked } = useAdminAuth()
  useLayoutEffect(() => {
    if (!blocked) return
    setLogoutBlocked(true)
    return () => setLogoutBlocked(false)
  }, [blocked, setLogoutBlocked])
}
