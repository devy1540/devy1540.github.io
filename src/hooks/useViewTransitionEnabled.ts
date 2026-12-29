import { useSyncExternalStore } from "react"

const reducedMotionQuery = "(prefers-reduced-motion: reduce)"

function subscribe(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

export function isViewTransitionEnabled() {
  return typeof document !== "undefined"
    && typeof document.startViewTransition === "function"
    && !window.matchMedia(reducedMotionQuery).matches
}

export function useViewTransitionEnabled() {
  return useSyncExternalStore(subscribe, isViewTransitionEnabled, () => false)
}
