import { useRef, useEffect, type CSSProperties } from "react"
import { useLocation } from "react-router-dom"
import { AppNavLink } from "@/components/AppLink"
import { useAppNavigate } from "@/hooks/useAppNavigate"
import { Home, FileText, Tags, User, Library, BarChart3, ShieldCheck } from "lucide-react"
import {
  Sidebar as SidebarRoot,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip"
import { ThemeToggle } from "@/components/ThemeToggle"
import { ColorThemeSelector } from "@/components/ColorThemeSelector"
import { LanguageToggle } from "@/components/LanguageToggle"
import { SidebarInfoMenu } from "@/components/SidebarInfoMenu"
import { useLanguage } from "@/i18n"
import { useAdminAuth } from "@/lib/admin/useAdminAuth"
import { writerSignedIn } from "@/lib/admin/writer"
import { localizePath, stripLanguagePrefix } from "@/lib/i18n-routing"
import { SearchCommandTrigger } from "./SearchCommandTrigger"
import { useIsHydrated } from "@/hooks/useHydratedSearchParams"

const navIcons = {
  home: Home,
  posts: FileText,
  series: Library,
  tags: Tags,
  analytics: BarChart3,
  about: User,
} as const

export function AppSidebar() {
  return <TooltipProvider delayDuration={250}><SidebarContents /></TooltipProvider>
}

function SidebarContents() {
  const { pathname } = useLocation()
  const { language, t } = useLanguage()
  const { isAdmin } = useAdminAuth()
  const navigate = useAppNavigate()
  const { isMobile, setOpenMobile, openMobile, open, state } = useSidebar()
  const collapsed = !isMobile && state === "collapsed"
  const hydrated = useIsHydrated()

  const pendingNavigation = useRef<string | null>(null)

  useEffect(() => () => { pendingNavigation.current = null }, [pathname])

  function handleMobileNav(e: React.MouseEvent, to: string) {
    if (!isMobile || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    pendingNavigation.current = to
    setOpenMobile(false)
  }

  function handleMobileCloseAutoFocus(event: Event) {
    const to = pendingNavigation.current
    if (!to) return
    pendingNavigation.current = null
    event.preventDefault()
    void navigate(to)
  }

  const readingItems = [
    { label: t.common.home, to: localizePath("/", language), basePath: "/", icon: navIcons.home },
    { label: t.common.posts, to: localizePath("/posts", language), basePath: "/posts", icon: navIcons.posts },
    { label: t.common.series, to: localizePath("/series", language), basePath: "/series", icon: navIcons.series },
    { label: t.common.tags, to: localizePath("/tags", language), basePath: "/tags", icon: navIcons.tags },
  ]
  const blogItems = [
    { label: t.common.about, to: localizePath("/about", language), basePath: "/about", icon: navIcons.about },
    { label: t.common.analytics, to: localizePath("/analytics", language), basePath: "/analytics", icon: navIcons.analytics },
  ]
  const navGroups = [
    { key: "reading", label: t.components.readingGroup, items: readingItems },
    { key: "blog", label: t.components.blogGroup, items: blogItems },
  ]

  const actions = [
    { key: "theme", label: t.components.toggleTheme, element: <ThemeToggle /> },
    { key: "color", label: t.components.colorTheme, element: <ColorThemeSelector /> },
    { key: "language", label: t.components.toggleLanguage, element: <LanguageToggle /> },
    { key: "info", label: t.components.blogInfo, element: <SidebarInfoMenu onNavigate={handleMobileNav} /> },
  ]

  function isActive(basePath: string) {
    const currentPath = stripLanguagePrefix(pathname).replace(/\/+$/, "") || "/"
    if (basePath === "/") return currentPath === "/"
    return currentPath === basePath || currentPath.startsWith(`${basePath}/`)
  }

  return (
    <SidebarRoot collapsible="icon" onMobileCloseAutoFocus={handleMobileCloseAutoFocus}>
      <SidebarHeader className="h-16 shrink-0 justify-center px-2 py-0">
        <div className="relative flex h-8 items-center">
          <AppNavLink
            to={localizePath("/", language)}
            onClick={event => handleMobileNav(event, localizePath("/", language))}
            aria-hidden={collapsed || undefined}
            tabIndex={collapsed ? -1 : undefined}
            className="sidebar-brand absolute left-2 text-lg font-bold tracking-tight hover:opacity-80"
          >
            Devy
          </AppNavLink>
          <Tooltip>
            <TooltipTrigger asChild>
              <SidebarTrigger disabled={!hydrated} className="ml-auto size-8 shrink-0" aria-label={isMobile ? t.components.closeMenu : state === "expanded" ? t.components.collapseSidebar : t.components.expandSidebar} aria-expanded={isMobile ? openMobile : open} />
            </TooltipTrigger>
            <TooltipContent side="right">{isMobile ? t.components.closeMenu : state === "expanded" ? t.components.collapseSidebar : t.components.expandSidebar}</TooltipContent>
          </Tooltip>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="pb-0">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem><SearchCommandTrigger variant="sidebar" /></SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {navGroups.map(group => <SidebarGroup key={group.key} role="group" aria-label={group.label} className="py-1">
          <SidebarGroupLabel asChild className="group-data-[collapsible=icon]:pointer-events-none"><h2>{group.label}</h2></SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.basePath)}
                    tooltip={item.label}
                  >
                    <AppNavLink
                      to={item.to}
                      aria-label={item.label}
                      onClick={(e) => handleMobileNav(e, item.to)}
                    >
                      {({ isPending }) => (
                        <>
                          <item.icon className={isPending ? "animate-pulse motion-reduce:animate-none" : undefined} />
                          <span className="sidebar-menu-label">{item.label}</span>
                        </>
                      )}
                    </AppNavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              {(isAdmin || writerSignedIn) && group.key === "blog" && (
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isActive("/admin")} tooltip="관리자">
                    <AppNavLink to="/admin" onClick={(e) => handleMobileNav(e, "/admin")}>
                      <ShieldCheck />
                      <span className="sidebar-menu-label">관리자</span>
                    </AppNavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>)}
      </SidebarContent>

      <SidebarFooter className="gap-0 p-2">
        <div className="sidebar-actions" style={{ "--action-count": actions.length } as CSSProperties}>
          {actions.map(({ key, label, element }, index) => <div key={key} className="sidebar-action" style={{ "--action-index": index } as CSSProperties}>
            <Tooltip>
              <TooltipTrigger asChild>{element}</TooltipTrigger>
              <TooltipContent side={collapsed ? "right" : "top"}>{label}</TooltipContent>
            </Tooltip>
          </div>)}
        </div>
      </SidebarFooter>

      <SidebarRail />
    </SidebarRoot>
  )
}
