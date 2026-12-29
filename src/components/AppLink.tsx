import type { ComponentProps } from "react"
import { Link, NavLink, useLocation, useResolvedPath, type To } from "react-router-dom"
import { useViewTransitionEnabled } from "@/hooks/useViewTransitionEnabled"

// Same-page anchors and collection filters keep their own scroll and focus.
function usePageTransition(to: To, requested?: boolean) {
  const enabled = useViewTransitionEnabled()
  const current = useLocation()
  const target = useResolvedPath(to)
  return enabled && (requested ?? target.pathname !== current.pathname)
}

export function AppLink({ to, viewTransition, ...props }: ComponentProps<typeof Link>) {
  const transition = usePageTransition(to, viewTransition)
  return <Link {...props} to={to} viewTransition={transition} />
}

export function AppNavLink({ to, viewTransition, ...props }: ComponentProps<typeof NavLink>) {
  const transition = usePageTransition(to, viewTransition)
  return <NavLink {...props} to={to} viewTransition={transition} />
}
