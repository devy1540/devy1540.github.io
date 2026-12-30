import { useLayoutEffect } from "react"

export function Theme({ mode, color }: { mode: string; color: string }) {
  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.toggle("dark", mode === "dark")
    root.dataset.color = color === "neutral" ? "" : color
  }, [mode, color])
  return null
}
