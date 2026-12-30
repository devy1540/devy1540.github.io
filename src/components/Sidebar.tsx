import { SITE } from "@/lib/seo"
import { useRef, useEffect, type CSSProperties } from "react"
import { useLocation } from "react-router-dom"
import { AppNavLink } from "@/components/AppLink"
import { useAppNavigate } from "@/hooks/useAppNavigate"
import { Home, FileText, Tags, User, Library, BarChart3, Files, PenLine, Settings } from "lucide-react"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip"
import { ThemeToggle } from "@/components/ThemeToggle"
import { ColorThemeSelector } from "@/components/ColorThemeSelector"
import { LanguageToggle } from "@/components/LanguageToggle"
import { SidebarInfoMenu } from "@/components/SidebarInfoMenu"
import { useLanguage } from "@/i18n"
import { useAdminAuth } from "@/lib/admin/useAdminAuth"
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

function AdminMenuSkeleton() {
  return (
    <SidebarGroup aria-hidden="true" className="admin-menu-skeleton pointer-events-none py-1">
      <SidebarGroupLabel>
        <Skeleton className="h-3 w-10 bg-sidebar-foreground/10" />
      </SidebarGroupLabel>
      <SidebarMenu>
        {["w-10", "w-16", "w-20"].map(width => (
          <SidebarMenuItem key={width} className="flex h-8 items-center gap-2 overflow-hidden px-2">
            <Skeleton className="size-4 shrink-0 rounded-sm bg-sidebar-foreground/15" />
            <Skeleton className={`sidebar-menu-label h-3 shrink-0 bg-sidebar-foreground/15 ${width}`} />
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}

function SidebarContents() {
  const { pathname, search } = useLocation()
  const { language, t } = useLanguage()
  const { isAdmin, status } = useAdminAuth()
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

  const currentPath = stripLanguagePrefix(pathname).replace(/\/+$/, "") || "/"
  function publicItem(key: keyof typeof navIcons, path: string) {
    const active = currentPath === path || currentPath.startsWith(`${path}/`)
    return { label: t.common[key], to: localizePath(path, language), icon: navIcons[key], active }
  }

  const navGroups = [
    { key: "reading", label: t.components.readingGroup, items: [
      publicItem("home", "/"), publicItem("posts", "/posts"),
      publicItem("series", "/series"), publicItem("tags", "/tags"),
    ] },
    { key: "blog", label: t.components.blogGroup, items: [
      publicItem("about", "/about"), publicItem("analytics", "/analytics"),
    ] },
  ]
  if (isAdmin) {
    const params = new URLSearchParams(search)
    const settings = currentPath === "/admin" && params.get("view") === "settings"
    const writing = currentPath === "/admin/write"
    const editing = writing && params.has("edit")
    navGroups.push({ key: "admin", label: t.components.adminGroup, items: [
      { label: t.components.myPosts, to: "/admin/", icon: Files, active: (currentPath === "/admin" && !settings) || editing },
      { label: t.components.newPost, to: "/admin/write/", icon: PenLine, active: writing && !editing },
      { label: t.components.blogSettings, to: "/admin/?view=settings", icon: Settings, active: settings },
    ] })
  }

  const actions = [
    { key: "theme", label: t.components.toggleTheme, element: <ThemeToggle /> },
    { key: "color", label: t.components.colorTheme, element: <ColorThemeSelector /> },
    { key: "language", label: t.components.toggleLanguage, element: <LanguageToggle /> },
    { key: "info", label: t.components.blogInfo, element: <SidebarInfoMenu onNavigate={handleMobileNav} /> },
  ]

  return (
    <SidebarRoot collapsible="icon" onMobileCloseAutoFocus={handleMobileCloseAutoFocus}>
      <SidebarHeader className="h-16 shrink-0 justify-center px-2 py-0">
        <div className="relative flex h-8 items-center">
          <AppNavLink
            to={localizePath("/", language)}
            onClick={event => handleMobileNav(event, localizePath("/", language))}
            aria-hidden={collapsed || undefined}
            tabIndex={collapsed ? -1 : undefined}
            className="sidebar-brand absolute left-2 right-10 truncate text-lg font-bold tracking-tight hover:opacity-80"
          >
            {SITE.name}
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
                    isActive={item.active}
                    tooltip={item.label}
                  >
                    <AppNavLink
                      to={item.to}
                      aria-label={item.label}
                      aria-current={item.active ? "page" : false}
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
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>)}
        {status === "checking" && !isAdmin && <AdminMenuSkeleton />}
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
