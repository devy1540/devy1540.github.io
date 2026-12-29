import { useCallback } from "react"
import { useNavigate, type NavigateFunction, type NavigateOptions, type To } from "react-router-dom"
import { isViewTransitionEnabled } from "@/hooks/useViewTransitionEnabled"

export function useAppNavigate(): NavigateFunction {
  const navigate = useNavigate()

  return useCallback((to: To | number, options?: NavigateOptions) => {
    if (typeof to === "number") return navigate(to)
    return navigate(to, {
      ...options,
      viewTransition: options?.viewTransition !== false && isViewTransitionEnabled(),
    })
  }, [navigate])
}
