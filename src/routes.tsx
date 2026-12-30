import type { LoaderFunctionArgs, RouteObject } from "react-router-dom"
import { RootLayout } from "./layouts/RootLayout"
import { HomePage } from "./pages/HomePage"
import { ErrorPage } from "./pages/ErrorPage"
import { NotFoundPage } from "./pages/NotFoundPage"
import { loadRouteModule, type RouteComponentKey, type ResolvedRouteComponents } from "./lib/route-modules"
import { preloadPostForPath } from "./lib/posts"
export { preloadRouteComponents } from "./lib/route-modules"

function routeComponent(key: RouteComponentKey, resolvedComponents: ResolvedRouteComponents) {
  const Component = resolvedComponents[key]
  return Component ? { Component } : { lazy: () => loadRouteModule(key) }
}

async function postContentLoader({ request }: LoaderFunctionArgs) {
  await preloadPostForPath(new URL(request.url).pathname)
  return null
}

export function createRoutes(resolvedComponents: ResolvedRouteComponents = {}, fallback404 = false): RouteObject[] {
  if (fallback404) return [{
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [{ path: "*", element: <NotFoundPage /> }],
  }]
  const childRoutes: RouteObject[] = [
    { index: true, element: <HomePage /> },
    { path: "posts", ...routeComponent("posts", resolvedComponents) },
    { id: "post", path: "posts/:slug", loader: postContentLoader, ...routeComponent("post", resolvedComponents) },
    { path: "tags", ...routeComponent("tags", resolvedComponents) },
    { path: "series", ...routeComponent("series", resolvedComponents) },
    { path: "search", ...routeComponent("search", resolvedComponents) },
    { path: "analytics", ...routeComponent("analytics", resolvedComponents) },
    { path: "about", ...routeComponent("about", resolvedComponents) },
    { path: "about/projects/:slug", ...routeComponent("project", resolvedComponents) },
    { path: "privacy", ...routeComponent("privacy", resolvedComponents) },
  ]

  return [
    {
      element: <RootLayout />,
      errorElement: <ErrorPage />,
      children: [
        ...childRoutes,
        { path: "en", children: childRoutes.map((route) => route.id ? { ...route, id: `${route.id}-en` } : route) },
        { path: "admin", ...routeComponent("admin", resolvedComponents) },
        ...(import.meta.env.DEV && import.meta.env.MODE === "writer" ? [
          { path: "admin/write", ...routeComponent("writer", resolvedComponents) },
        ] : [
          { path: "admin/callback", ...routeComponent("adminCallback", resolvedComponents) },
        ]),
        { path: "*", element: <NotFoundPage /> },
      ],
    },
  ]
}
