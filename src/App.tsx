import { useState } from "react"
import { createBrowserRouter, RouterProvider } from "react-router-dom"
import type { RouteObject } from "react-router-dom"
import { createRoutes } from "./routes"

interface AppProps {
  routes?: RouteObject[]
}

export function App({ routes }: AppProps) {
  const [router] = useState(() => createBrowserRouter(routes ?? createRoutes(), {
    // main.tsx prepares the initial route and article body before hydration.
    hydrationData: { loaderData: { post: null, "post-en": null } },
  }))

  return <RouterProvider router={router} />
}
