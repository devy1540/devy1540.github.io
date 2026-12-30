import type { Meta, StoryObj } from "@storybook/react-vite"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"

const meta = {
  title: "Components/Input",
  component: Input,
  args: { placeholder: "태그 검색", disabled: false, "aria-invalid": false },
  argTypes: { "aria-invalid": { control: "boolean" } },
  render: props => (
    <div className="relative mx-auto max-w-md">
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input {...props} aria-label="태그 검색" className="pl-9" />
    </div>
  ),
} satisfies Meta<typeof Input>
export default meta
export const SearchField: StoryObj<typeof meta> = {}
