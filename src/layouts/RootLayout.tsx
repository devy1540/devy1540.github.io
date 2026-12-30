import { SITE } from "@/lib/seo"
import { useLayoutEffect, useRef, type ReactNode } from "react"
import { isViewTransitionEnabled } from "@/hooks/useViewTransitionEnabled"
import { Outlet, useLocation } from "react-router-dom"
import { SidebarProvider, SidebarInset, useSidebar } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { PanelLeft } from "lucide-react"
import { useIsHydrated } from "@/hooks/useHydratedSearchParams"
import { AppSidebar } from "@/components/Sidebar"
import { KeyboardShortcutsProvider } from "@/components/KeyboardShortcuts"
import { ScrollToTop } from "@/components/ScrollToTop"
import { SearchCommandProvider } from "@/components/SearchCommand"
import { SearchCommandTrigger } from "@/components/SearchCommandTrigger"
import { ScrollToTopButton } from "@/components/ScrollToTopButton"
import { Confetti } from "@/components/Confetti"
import { LanguageSuggestionBanner } from "@/components/LanguageSuggestionBanner"
import { NavigationStatus } from "@/components/NavigationStatus"
import { RoutePreloader } from "@/components/RoutePreloader"
import { getRouteLanguage } from "@/lib/i18n-routing"
import { useLanguage } from "@/i18n"

function RouteLanguageSync() {
  const location = useLocation()
  const { language, setLanguage } = useLanguage()
  const routeLanguage = getRouteLanguage(location.pathname)

  useLayoutEffect(() => {
    if (language !== routeLanguage) setLanguage(routeLanguage, { persist: false })
  }, [language, routeLanguage, setLanguage])

  return null
}

function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const ref = useRef<HTMLDivElement>(null)
  const pageKey = pathname.replace(/\/+$/, "") || "/"

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    element.classList.remove("page-transition-fallback")
    if (isViewTransitionEnabled() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    void element.offsetWidth
    element.classList.add("page-transition-fallback")
  }, [pageKey])

  return <div ref={ref} className="page-transition">{children}</div>
}

function MobileHeader() {
  const { t } = useLanguage()
  const { openMobile, setOpenMobile } = useSidebar()
  const hydrated = useIsHydrated()
  return <header data-mobile-header className="sticky top-0 z-40 flex h-12 items-center gap-2 bg-background px-4 md:hidden">
    <Button data-mobile-menu-trigger disabled={!hydrated} variant="ghost" size="icon" className="size-11" aria-label={t.components.openMenu} aria-expanded={openMobile} onClick={() => setOpenMobile(!openMobile)}>
      <PanelLeft className="size-4" />
    </Button>
    <span className="truncate font-bold text-lg tracking-tight">{SITE.name}</span>
    <div className="ml-auto"><SearchCommandTrigger /></div>
  </header>
}

export function RootLayout() {
  const { t } = useLanguage()
  return (
    <SidebarProvider>
      <KeyboardShortcutsProvider>
        <SearchCommandProvider>
          <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:shadow-lg">{t.common.skipToContent}</a>
          <NavigationStatus />
          <RoutePreloader />
          <ScrollToTop />
          <RouteLanguageSync />
          <Confetti />
          <AppSidebar />
          <SidebarInset>
            <MobileHeader />
            <LanguageSuggestionBanner />
            <main id="main-content" tabIndex={-1} className="min-w-0 px-4 md:px-20 py-8 not-target:focus:outline-hidden">
              <PageTransition>
                <Outlet />
              </PageTransition>
            </main>
            <ScrollToTopButton />
          </SidebarInset>
        </SearchCommandProvider>
      </KeyboardShortcutsProvider>
    </SidebarProvider>
  )
}
