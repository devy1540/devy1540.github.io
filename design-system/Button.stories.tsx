import type { Meta, StoryObj } from "@storybook/react-vite"
import { ArrowRight, Search } from "lucide-react"
import { Button } from "@/components/ui/button"

const meta = {
  title: "Components/Button",
  component: Button,
  parameters: { layout: "centered" },
  args: { variant: "default", size: "default", disabled: false, children: "글 목록 보기" },
  argTypes: {
    variant: { control: "select", options: ["default", "outline", "secondary", "ghost", "destructive", "link"] },
    size: { control: "inline-radio", options: ["xs", "sm", "default", "lg"] },
    disabled: { control: "boolean" },
    children: { control: "text", name: "문구" },
  },
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  render: ({ children, ...props }) => <Button {...props}>{children}<ArrowRight /></Button>,
}
export const Secondary: Story = { args: { variant: "outline", children: "소개" } }
export const Disabled: Story = { args: { disabled: true } }
export const Icon: Story = {
  parameters: { controls: { exclude: ["문구", "children"] } },
  args: { variant: "ghost", size: "icon" },
  argTypes: { size: { options: ["icon-xs", "icon-sm", "icon", "icon-lg"] } },
  render: props => <Button {...props} aria-label="검색"><Search /></Button>,
}
