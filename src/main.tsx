import { createRoot, hydrateRoot } from "react-dom/client"
import { AppProviders } from "./app-shell"
import { App } from "./App"
import { createRoutes, preloadRouteComponents } from "./routes"
import "./index.css"
import { seedPostHydrationData, seedLocalPosts } from "./lib/posts"
import { localWriter, loadLocalPublications, readSettings, applyLocalSettings } from "./lib/admin/writer"
import { AppLoadError } from "./pages/ErrorPage"
import { getRouteLanguage } from "./lib/i18n-routing"

async function start() {
  const root = document.getElementById("root")!
  if (import.meta.env.DEV && localWriter) {
    try {
      seedLocalPosts(await loadLocalPublications())
      applyLocalSettings(await readSettings())
    } catch {
      // A reader without the local owner session sees only repository posts.
    }
  }
  const fallback404 = root.dataset.prerenderRoute === "/404/"
  const postData = document.getElementById("post-hydration-data")?.textContent
  if (postData) {
    try { seedPostHydrationData(JSON.parse(postData)) } catch { /* Fall back to the article loader. */ }
  }
  const resolvedComponents = fallback404 ? {} : await preloadRouteComponents(window.location.pathname)
  const routes = createRoutes(resolvedComponents, fallback404)
  const app = (
    <AppProviders initialLanguage={fallback404 ? "ko" : undefined}>
      <App routes={routes} />
    </AppProviders>
  )

  if (root.hasChildNodes()) {
    hydrateRoot(root, app)
  } else {
    createRoot(root).render(app)
  }
}

void start().catch((error: unknown) => {
  console.error("Failed to initialize the page", error)
  const root = document.getElementById("root")!
  // A failed client chunk must not replace a readable prerendered page with
  // an indexable error screen. Its ordinary links still work without React.
  if (root.hasChildNodes()) return

  createRoot(root).render(
    <AppProviders initialLanguage={getRouteLanguage(window.location.pathname)}>
      <AppLoadError />
    </AppProviders>
  )
})
