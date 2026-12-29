import type { Language } from "@/i18n"
import { KO_CASES } from "./cases-ko"
import { EN_CASES } from "./cases-en"

export interface FlowStep {
  label: string
  note?: string
  /** strong: 핵심 단계, muted: 다시 하지 않거나 건너뛰는 단계 */
  tone?: "strong" | "muted"
  /** 동시에 처리하는 항목. 있으면 label 아래에 나란히 쌓아 보여준다. */
  parallel?: string[]
}

export interface FlowRow {
  label?: string
  steps: FlowStep[]
}

export type FlowConnection =
  | { protocol: string }
  | { request: string; response: string }

export interface FlowSide {
  rows: FlowRow[]
  text: string
}

export interface SequenceMessage {
  from: number
  /** from과 같으면 해당 참여자가 스스로 하는 일 */
  to: number
  label: string
  dashed?: boolean
  mark?: number
}

export type CaseBlock =
  | { type: "text"; text: string }
  | { type: "note"; text: string }
  | { type: "flow"; rows: FlowRow[] }
  | { type: "exchange"; nodes: [FlowStep, FlowStep, FlowStep]; links: [FlowConnection, FlowConnection] }
  | { type: "audio-retry"; prompt: string; options: [string, string, string]; source: string; tracks: [string, string]; success: string; failure: string; retry: string; reuse: string; merged: string; failed: string }
  | { type: "compare"; before: FlowSide; after: FlowSide }
  | { type: "sequence"; actors: string[]; messages: SequenceMessage[] }
  | { type: "scenario"; prompt: string; options: { label: string; steps: FlowStep[]; text?: string }[] }
  | { type: "table"; head?: string[]; rows: string[][]; numbered?: boolean; mobile?: "compact" | "stacked"; mobileLabels?: string[] }
  | { type: "bars"; rows: { label: string; value: number; text: string; remainder?: string }[] }
  | { type: "metrics"; items: { value: string; label: string; note: string }[]; summary?: string }
  | { type: "samples"; items: { title: string; lines: string[]; strong?: boolean }[] }

export type CaseSectionKind = "problem" | "decision" | "work" | "result"

export interface CasePoint {
  toc: string
  title: string
  blocks: CaseBlock[]
}

export interface CaseSection {
  kind: CaseSectionKind
  points: CasePoint[]
}

export interface CasePart {
  title?: string
  sections: CaseSection[]
}

export interface CaseStudy {
  slug: string
  period: string
  tech: string[]
  intro: string[]
  parts: CasePart[]
  relatedPosts?: string[]
  relatedLinks?: { title: string; url: string }[]
}

export function getCase(slug: string, language: Language) {
  const cases = language === "ko" ? KO_CASES : EN_CASES
  return cases.find(item => item.slug === slug)
}
