import { createComponent, createIntegration } from "@gitbook/runtime"
import { storyPath } from "./story"
import { SITE } from "../src/lib/seo"

const story = createComponent<{ story?: string }>({
  componentId: "devy-story",
  async render({ props }) {
    const path = storyPath(props.story)
    if (!path) {
      return { type: "block", children: [{ type: "text", children: ["스토리 ID를 확인해 주세요."] }] }
    }
    return {
      type: "block",
      children: [{ type: "webframe", source: { url: SITE.url + path }, aspectRatio: 1.15 }],
    }
  },
})

export default createIntegration({ components: [story] })
