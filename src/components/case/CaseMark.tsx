export function CaseMark({ value }: { value: number }) {
  return (
    <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-foreground align-text-bottom text-[10px] font-semibold text-background">
      {value}
    </span>
  )
}
