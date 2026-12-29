import { useState } from "react"
import { ArrowDown, ArrowUp, ArrowUpDown, AudioLines, CircleCheck, CircleX, RotateCw } from "lucide-react"
import type { CaseBlock, FlowConnection } from "@/data/cases"
import { cn } from "@/lib/utils"
import { StepBox } from "./CaseFlow"
import { ChoiceGroup } from "./ChoiceGroup"

function Connection({ link }: { link: FlowConnection }) {
  if ("protocol" in link) {
    return (
      <div className="flex items-center justify-center gap-2 py-1.5 text-xs font-semibold text-primary @min-[33rem]/study:flex-col @min-[33rem]/study:gap-1">
        <span>{link.protocol}</span>
        <ArrowUpDown aria-hidden="true" className="size-5 @min-[33rem]/study:rotate-90" />
      </div>
    )
  }
  return (
    <div className="flex items-center justify-center gap-4 py-2 text-xs @min-[33rem]/study:flex-col @min-[33rem]/study:gap-1">
      <span className="flex items-center gap-1 text-muted-foreground @min-[33rem]/study:flex-col">
        {link.request}<ArrowDown aria-hidden="true" className="size-4 @min-[33rem]/study:-rotate-90" />
      </span>
      <span className="flex items-center gap-1 font-semibold text-primary @min-[33rem]/study:flex-col">
        <ArrowUp aria-hidden="true" className="size-4 @min-[33rem]/study:-rotate-90" />{link.response}
      </span>
    </div>
  )
}

export function Exchange({ nodes, links }: Extract<CaseBlock, { type: "exchange" }>) {
  return (
    <div className="grid rounded-lg border bg-muted/25 p-4 @min-[33rem]/study:grid-cols-[1fr_5.25rem_1.15fr_5.25rem_1fr] @min-[33rem]/study:items-center">
      <StepBox step={nodes[0]} />
      <Connection link={links[0]} />
      <StepBox step={nodes[1]} />
      <Connection link={links[1]} />
      <StepBox step={nodes[2]} />
    </div>
  )
}

export function AudioRetry({ prompt, options, source, tracks, success, reuse, retry, merged, failed, failure }: Extract<CaseBlock, { type: "audio-retry" }>) {
  // Start with the partial failure to show both branches together.
  const [selected, setSelected] = useState(1)
  const stopped = selected === 2
  return (
    <div className="space-y-3">
      <ChoiceGroup label={prompt} options={options} selected={selected} onSelect={setSelected} />
      <figure className="rounded-lg border bg-muted/25 p-3 text-center text-sm @min-[30rem]/study:p-5">
        <figcaption className="mx-auto max-w-md text-balance">{source}</figcaption>
        <div aria-hidden="true" className="mx-auto mt-3 h-3 w-1/2 rounded-t-md border-x border-t border-muted-foreground/60" />
        <div aria-live="polite">
          <div className="grid grid-cols-2 gap-3">
            {tracks.map((track, index) => {
              const needsRetry = index === 1 && selected !== 0
              const Status = needsRetry ? RotateCw : CircleCheck
              return (
                <div key={track} className="rounded-md border bg-background px-2 py-3">
                  <div className="flex flex-wrap items-center justify-center gap-1.5 font-medium">
                    <AudioLines className="size-4 text-muted-foreground" aria-hidden="true" />{track}
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">{needsRetry ? failure : success}</div>
                  {selected !== 0 && (
                    <div className="mt-1 flex flex-wrap items-center justify-center gap-1 text-[13px] font-medium text-primary">
                      <Status className="size-3.5" aria-hidden="true" />{needsRetry ? retry : reuse}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <div aria-hidden="true" className="mx-auto h-3 w-1/2 rounded-b-md border-x border-b border-muted-foreground/60" />
          <ArrowDown className="mx-auto mb-1.5 size-4 text-muted-foreground" aria-hidden="true" />
          <div className={cn("flex items-center justify-center gap-1.5 text-balance font-semibold", stopped && "text-destructive")}>
            {stopped && <CircleX className="size-4 shrink-0" aria-hidden="true" />}
            {stopped ? failed : merged}
          </div>
        </div>
      </figure>
    </div>
  )
}
