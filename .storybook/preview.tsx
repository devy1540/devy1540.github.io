import type { Preview } from "@storybook/react-vite"
import { Theme } from "./Theme"
import { MemoryRouter } from "react-router-dom"
import { LanguageProvider } from "@/i18n"
import { colorPresets } from "@/lib/color-presets"
import "@/index.css"
import "./preview.css"

const preview: Preview = {
  globalTypes: {
    mode: { toolbar: { icon: "moon", items: ["light", "dark"], dynamicTitle: true } },
    color: {
      toolbar: {
        icon: "paintbrush",
        items: colorPresets.map(({ name, value }) => ({ title: name, value: value || "neutral" })),
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { mode: "light", color: "neutral" },
  parameters: {
    layout: "fullscreen",
    backgrounds: { disable: true },
    options: { storySort: { order: ["Foundations", "Components", "Patterns"] } },
  },
  decorators: [
    (Story, { globals }) => (
      <MemoryRouter>
        <LanguageProvider initialLanguage="ko">
          <Theme mode={globals.mode} color={globals.color} />
          <main className="dds-stage"><Story /></main>
        </LanguageProvider>
      </MemoryRouter>
    ),
  ],
}

export default preview
