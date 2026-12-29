import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export function ChoiceGroup({ label, options, selected, onSelect }: {
  label: string
  options: string[]
  selected: number
  onSelect: (index: number) => void
}) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      spacing={1}
      aria-label={label}
      value={String(selected)}
      // 이미 고른 항목을 다시 누르면 빈 값이 온다. 항상 하나는 선택된 상태로 둔다.
      onValueChange={(value) => { if (value) onSelect(Number(value)) }}
      className="max-w-full flex-wrap"
    >
      {options.map((option, index) => (
        <ToggleGroupItem
          key={option}
          value={String(index)}
          className="h-auto min-h-8 max-w-full shrink whitespace-normal py-1 text-left font-normal shadow-none data-[state=on]:border-foreground data-[state=on]:bg-foreground data-[state=on]:text-background"
        >
          {option}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
