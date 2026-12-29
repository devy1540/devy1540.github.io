import { useState } from "react"
import type { CaseBlock } from "@/data/cases"
import { cn, renderBold } from "@/lib/utils"
import { CaseCompare, CaseFlow } from "./CaseFlow"
import { AudioRetry, Exchange } from "./CaseDiagrams"
import { CaseMark } from "./CaseMark"
import { CaseSequence } from "./CaseSequence"
import { ChoiceGroup } from "./ChoiceGroup"

type BlockOf<T extends CaseBlock["type"]> = Extract<CaseBlock, { type: T }>

function Scenario({ prompt, options }: BlockOf<"scenario">) {
  const [selected, setSelected] = useState(0)
  const option = options[selected]
  if (!option) return null
  return (
    <div className="space-y-3">
      <div className="space-y-2.5">
        <p className="text-sm font-medium">{prompt}</p>
        <ChoiceGroup label={prompt} options={options.map((item) => item.label)} selected={selected} onSelect={setSelected} />
      </div>
      <div aria-live="polite">
        <CaseFlow rows={[{ steps: option.steps }]} />
        {option.text && <p className="mt-3 text-sm leading-relaxed">{renderBold(option.text)}</p>}
      </div>
    </div>
  )
}

function Table({ head, rows, numbered, mobile, mobileLabels }: BlockOf<"table">) {
  const layout = head && head.length > 2 ? mobile ?? "stacked" : undefined
  return (
    <div data-study-table={layout} className={cn("rounded-lg border px-3 py-1.5", mobileLabels && "short-labels")}>
      <table className="w-full border-collapse text-sm">
        {head && (
          <thead>
            <tr className="border-b">
              {head.map((cell) => <th key={cell} scope="col" className="py-2 pr-2.5 text-left text-xs font-normal text-muted-foreground last:pr-0">{cell}</th>)}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-b last:border-b-0">
              {row.map((cell, cellIndex) => cellIndex === 0
                ? (
                  <th key={cellIndex} scope="row" className="w-1/4 min-w-20 py-2.5 pr-2.5 text-left align-top font-medium">
                    {numbered && <><CaseMark value={index + 1} />{" "}</>}{cell}
                  </th>
                )
                : (
                  <td key={cellIndex} className="py-2.5 pr-2.5 align-top leading-relaxed last:pr-0">
                    {layout === "stacked" && (
                      <span aria-hidden="true" className="hidden text-xs text-muted-foreground">
                        {mobileLabels?.[cellIndex - 1] ?? head?.[cellIndex]}
                      </span>
                    )}
                    <span>{renderBold(cell)}</span>
                  </td>
                ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Bars({ rows }: BlockOf<"bars">) {
  return (
    <dl className="space-y-3">
      {rows.map((row) => (
        <div key={row.label} className="grid gap-1 @min-[26rem]/study:grid-cols-[6rem_minmax(0,1fr)] @min-[26rem]/study:items-center">
          <dt className="text-sm text-muted-foreground">{row.label}</dt>
          <dd className="space-y-1">
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm font-medium tabular-nums">
              <span>{row.text}</span>
              {row.remainder && <span className="text-muted-foreground">{row.remainder}</span>}
            </div>
            <div aria-hidden="true" className={cn("h-2.5 overflow-hidden rounded-sm bg-muted", row.remainder && "bg-primary/20")}>
              <div className="h-full bg-primary" style={{ width: `${row.value}%` }} />
            </div>
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Metrics({ items, summary }: BlockOf<"metrics">) {
  return (
    <div className="rounded-lg bg-muted/50 p-5">
      <dl className="divide-y">
        {items.map((item) => (
          <div key={item.label} className="grid gap-x-6 gap-y-0.5 py-3 first:pt-0 last:pb-0 @min-[32rem]/study:grid-cols-[12rem_minmax(0,1fr)] @min-[32rem]/study:items-baseline">
            <dt className="text-sm font-medium @min-[32rem]/study:order-2">
              {item.label}
              <span className="mt-0.5 block font-normal text-muted-foreground">{item.note}</span>
            </dt>
            <dd className="order-first text-xl font-bold tracking-tight text-primary">{item.value}</dd>
          </div>
        ))}
      </dl>
      {summary && <p className="mt-3 border-t pt-3 text-sm leading-relaxed">{renderBold(summary)}</p>}
    </div>
  )
}

function Samples({ items }: BlockOf<"samples">) {
  return (
    <div className="grid gap-3 @min-[45rem]/study:grid-cols-3">
      {items.map((item) => (
        <div key={item.title} className="flex flex-col gap-1.5">
          <p className="text-xs font-medium">{item.title}</p>
          <pre className={cn("flex-1 overflow-x-auto rounded-lg border bg-muted/30 p-3 text-xs leading-relaxed", item.strong && "border-foreground")}>{item.lines.join("\n")}</pre>
        </div>
      ))}
    </div>
  )
}

export function CaseBlockView({ block }: { block: CaseBlock }) {
  switch (block.type) {
    case "text": return <p className="leading-[1.85]">{renderBold(block.text)}</p>
    case "note": return <p className="text-sm leading-relaxed text-muted-foreground">{block.text}</p>
    case "flow": return <div className="rounded-lg border bg-muted/25 p-4"><CaseFlow rows={block.rows} /></div>
    case "compare": return <CaseCompare before={block.before} after={block.after} />
    case "exchange": return <Exchange {...block} />
    case "audio-retry": return <AudioRetry {...block} />
    case "sequence": return <CaseSequence actors={block.actors} messages={block.messages} />
    case "scenario": return <Scenario {...block} />
    case "table": return <Table {...block} />
    case "bars": return <Bars {...block} />
    case "metrics": return <Metrics {...block} />
    case "samples": return <Samples {...block} />
  }
}
