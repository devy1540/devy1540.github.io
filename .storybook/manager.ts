import { addons } from "storybook/manager-api"
import { create } from "storybook/theming"

addons.setConfig({
  theme: create({
    base: "light",
    brandTitle: "Devy Blog",
    brandUrl: "https://dev.devy.dev/",
    colorSecondary: "#315ac7",
  }),
})
