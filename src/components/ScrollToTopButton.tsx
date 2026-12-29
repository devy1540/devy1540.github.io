import { useEffect, useState } from "react"
import { ArrowUpIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useT } from "@/i18n"
import { getScrollBehavior } from "@/lib/motion"
import { cn } from "@/lib/utils"

export function ScrollToTopButton({ inStudy = false }: { inStudy?: boolean }) {
  const [visible, setVisible] = useState(false)
  const t = useT()

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > 300)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <Button
      variant="outline"
      size="icon"
      className={cn(
        "rounded-full shadow-md transition-opacity duration-300",
        inStudy ? "study-top hidden" : "page-top fixed right-6 bottom-6 z-50",
        !visible && "pointer-events-none opacity-0",
      )}
      inert={!visible}
      onClick={() => window.scrollTo({ top: 0, behavior: getScrollBehavior() })}
      aria-label={t.components.scrollToTop}
    >
      <ArrowUpIcon className="size-4" />
    </Button>
  )
}
