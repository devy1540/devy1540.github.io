import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { SequenceMessage } from "@/data/cases"
import { useT } from "@/i18n"
import { cn } from "@/lib/utils"
import { CaseMark } from "./CaseMark"

function MessageRow({ message, columns, dimmed }: { message: SequenceMessage; columns: number; dimmed: boolean }) {
  const start = Math.min(message.from, message.to)
  const span = Math.abs(message.to - message.from)
  const width = 100 / columns
  const className = cn("relative py-2 transition-opacity motion-reduce:transition-none", dimmed && "opacity-25")

  if (span === 0) {
    return (
      <li className={className}>
        <div className="rounded border border-foreground bg-background px-1.5 py-1 text-center text-xs font-medium" style={{ marginLeft: `${start * width}%`, width: `${width}%` }}>
          {message.label}{message.mark && <> <CaseMark value={message.mark} /></>}
        </div>
      </li>
    )
  }

  const leftward = message.to < message.from
  return (
    <li className={className}>
      <div style={{ marginLeft: `${(start + 0.5) * width}%`, width: `${span * width}%` }}>
        <p className="px-2 pb-1 text-center text-xs leading-snug">
          <span className="bg-background box-decoration-clone px-0.5">{message.label}</span>
          {message.mark && <> <CaseMark value={message.mark} /></>}
        </p>
        <div aria-hidden="true" className={cn("relative border-t border-foreground", message.dashed && "border-dashed border-muted-foreground")}>
          <span className={cn("absolute -top-[4px] size-[7px] rotate-45 border-foreground", message.dashed && "border-muted-foreground", leftward ? "left-0 border-b border-l" : "right-0 border-r border-t")} />
        </div>
      </div>
    </li>
  )
}

export function CaseSequence({ actors, messages }: { actors: string[]; messages: SequenceMessage[] }) {
  const t = useT()
  // null이면 전체를 보여주고, 숫자면 그 단계까지만 강조한다.
  const [current, setCurrent] = useState<number | null>(null)
  const message = current === null ? null : messages[current]

  return (
    <div className="space-y-4 rounded-lg border bg-muted/20 p-3 @min-[32rem]/study:p-5">
      <div className="flex min-h-8 flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setCurrent(current === null ? 0 : null)}>
          {current === null ? t.about.playSteps : t.about.showAllSteps}
        </Button>
        {current !== null && (
          <>
            <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={t.about.previousStep} disabled={current === 0} onClick={() => setCurrent(current - 1)}>
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-xs tabular-nums text-muted-foreground">{current + 1} / {messages.length}</span>
            <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={t.about.nextStep} disabled={current === messages.length - 1} onClick={() => setCurrent(current + 1)}>
              <ChevronRight className="size-4" />
            </Button>
          </>
        )}
        <span className="text-sm font-medium" aria-live="polite">
          {message && `${actors[message.from]}${message.from === message.to ? "" : ` → ${actors[message.to]}`}: ${message.label}`}
        </span>
      </div>
      <div className="relative hidden @min-[29rem]/study:block">
        <div aria-hidden="true" className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${actors.length}, minmax(0, 1fr))` }}>
          {actors.map((actor) => <span key={actor} className="mx-auto w-px border-l border-dashed" />)}
        </div>
        <div className="relative grid" style={{ gridTemplateColumns: `repeat(${actors.length}, minmax(0, 1fr))` }}>
          {actors.map((actor) => (
            <div key={actor} className="px-1">
              <div className="mx-auto flex h-full max-w-40 items-center justify-center rounded-md border bg-background px-1.5 py-1.5 text-center text-xs font-medium sm:text-sm">{actor}</div>
            </div>
          ))}
        </div>
        <ol className="relative pb-2 pt-1">
          {messages.map((item, index) => <MessageRow key={index} message={item} columns={actors.length} dimmed={current !== null && index > current} />)}
        </ol>
      </div>
      <ol className="divide-y @min-[29rem]/study:hidden">
        {messages.map((item, i) => (
          <li key={i} className={cn("flex items-start gap-3 py-3 text-sm", current !== null && i > current && "opacity-30")}>
            <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", i === current ? "bg-primary" : "bg-foreground/25")} />
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                {actors[item.from]}{item.from !== item.to && " → " + actors[item.to]}
              </p>
              {item.label}{item.mark && <> <CaseMark value={item.mark} /></>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
