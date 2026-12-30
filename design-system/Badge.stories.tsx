import type { Meta, StoryObj } from "@storybook/react-vite"
import { Badge } from "@/components/ui/badge"

const meta = {
  title: "Components/Badge",
  component: Badge,
  parameters: { layout: "centered" },
  args: { variant: "secondary", children: "React" },
  argTypes: {
    variant: { control: "select", options: ["default", "secondary", "destructive", "outline", "ghost", "link"] },
    children: { control: "text", name: "태그" },
  },
} satisfies Meta<typeof Badge>

export default meta
export const Playground: StoryObj<typeof meta> = {}
export const Selection: StoryObj<typeof meta> = { args: { variant: "outline", children: "선택한 태그 · TypeScript" } }
