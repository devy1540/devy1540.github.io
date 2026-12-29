import { useState } from "react"
import { ArrowRight } from "lucide-react"
import type { FlowRow, FlowSide, FlowStep } from "@/data/cases"
import { useT } from "@/i18n"
import { cn, renderBold } from "@/lib/utils"
import { ChoiceGroup } from "./ChoiceGroup"

const toneClassName = {
  default: "border-border bg-background",
  strong: "border-primary bg-primary/[0.045]",
  muted: "border-transparent bg-muted text-muted-foreground",
}

export function StepBox({ step }: { step: FlowStep }) {
  return (
    <div className={cn("flex min-w-0 flex-1 flex-col justify-center rounded-md border px-2 py-2.5 text-center", toneClassName[step.tone ?? "default"])}>
      <span className="text-sm font-medium">{step.label}</span>
      {step.note && <span className="mt-1 text-xs text-muted-foreground">{step.note}</span>}
      {step.parallel && (
        <ul className="mt-2 flex flex-wrap justify-center gap-1">
          {step.parallel.map((item) => <li key={item} className="min-w-0 grow rounded border bg-background px-1.5 py-1 text-xs">{item}</li>)}
        </ul>
      )}
    </div>
  )
}

export function CaseFlow({ rows }: { rows: FlowRow[] }) {
  return (
    <div className="@container/flow space-y-3">
      {rows.map((row, rowIndex) => {
        // 단계가 많으면 더 넓은 화면에서만 가로로 놓는다.
        const long = row.steps.length > 4 || (row.steps.length > 3 && !!row.label)
        return (
          <div key={rowIndex} className={cn("flex flex-col gap-1.5", long ? "@min-[46rem]/flow:flex-row @min-[46rem]/flow:items-center" : "@min-[25rem]/flow:flex-row @min-[25rem]/flow:items-center")}>
            {row.label && <span className="w-24 shrink-0 text-xs text-muted-foreground">{row.label}</span>}
            <ol className={cn("flex min-w-0 flex-1 flex-col", long ? "@min-[46rem]/flow:flex-row" : "@min-[25rem]/flow:flex-row")}>
              {row.steps.map((step, index) => (
                <li key={index} className={cn("flex min-w-0 flex-1 flex-col items-stretch", long ? "@min-[46rem]/flow:flex-row" : "@min-[25rem]/flow:flex-row")}>
                  {index > 0 && (
                    <ArrowRight
                      aria-hidden="true"
                      className={cn("my-0.5 size-4 shrink-0 rotate-90 self-center text-muted-foreground", long ? "@min-[46rem]/flow:mx-0.5 @min-[46rem]/flow:my-0 @min-[46rem]/flow:rotate-0" : "@min-[25rem]/flow:mx-1 @min-[25rem]/flow:my-0 @min-[25rem]/flow:rotate-0")}
                    />
                  )}
                  <StepBox step={step} />
                </li>
              ))}
            </ol>
          </div>
        )
      })}
    </div>
  )
}

export function CaseCompare({ before, after }: { before: FlowSide; after: FlowSide }) {
  const t = useT()
  const [selected, setSelected] = useState(1)
  const side = selected === 0 ? before : after

  return (
    <div className="space-y-3">
      <ChoiceGroup label={t.about.compareStructure} options={[t.about.before, t.about.after]} selected={selected} onSelect={setSelected} />
      <CaseFlow rows={side.rows} />
      <p className="text-sm leading-relaxed text-muted-foreground" aria-live="polite">{renderBold(side.text)}</p>
    </div>
  )
}
