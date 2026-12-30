import { createContext, useContext } from "react"

export type AdminStatus = "checking" | "anonymous" | "owner" | "unavailable"

interface AdminAuthValue {
  isAdmin: boolean
  status: AdminStatus
  logout: () => Promise<void>
}

export const AdminAuthContext = createContext<AdminAuthValue | null>(null)

export function useAdminAuth() {
  const context = useContext(AdminAuthContext)
  if (!context) throw new Error("useAdminAuth must be used within an AdminAuthProvider")
  return context
}
