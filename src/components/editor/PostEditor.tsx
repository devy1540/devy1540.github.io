import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Bold, CodeXml, Heading2, Italic, List, SquareM, TextQuote } from "lucide-react"
import type { EditorState } from "prosemirror-state"
import type { EditorView } from "prosemirror-view"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { commandFor, isActive, mountEditor, parseEditorState, serializeMarkdown, type Format } from "./markdown-editor"
import "prosemirror-view/style/prosemirror.css"
import "./post-editor.css"

const tools = [
  { format: "heading", label: "소제목", Icon: Heading2, prefix: "## " },
  { format: "strong", label: "굵게", Icon: Bold, prefix: "**" },
  { format: "em", label: "기울임", Icon: Italic, prefix: "*" },
  { format: "bullet_list", label: "목록", Icon: List, prefix: "- " },
  { format: "blockquote", label: "인용", Icon: TextQuote, prefix: "> " },
  { format: "code", label: "코드", Icon: CodeXml, prefix: "`" },
] as const

type Session =
  | { mode: "rich"; markdown: string; state: EditorState }
  | { mode: "source"; markdown: string; state: EditorState | null; protectedSource: boolean }

function openDocument(markdown: string): Session {
  const state = parseEditorState(markdown)
  return state
    ? { mode: "rich", markdown, state }
    : { mode: "source", markdown, state: null, protectedSource: true }
}

interface PostEditorProps {
  markdown: string
  onChange: (markdown: string) => void
  preview: boolean
  children: ReactNode
}

export function PostEditor({ markdown, onChange, preview, children }: PostEditorProps) {
  const [session, setSession] = useState(() => openDocument(markdown))
  const root = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const raw = useRef<HTMLTextAreaElement>(null)
  const source = session.mode === "source"
  const rich = !preview && !source

  // 상위 컴포넌트에서 다른 문서를 지정할 때만 새로 파싱한다.
  if (session.markdown !== markdown) setSession(openDocument(markdown))

  const current = useRef({ session, onChange })
  useLayoutEffect(() => {
    current.current = { session, onChange }
    if (rich && session.state && view.current && view.current.state !== session.state) {
      view.current.updateState(session.state)
    }
  }, [session, onChange, rich])

  useLayoutEffect(() => {
    const state = current.current.session.state
    if (!rich || !state || !root.current) return
    const editor = mountEditor(root.current, state, next => {
      const previous = current.current.session
      const value = next.doc === previous.state?.doc ? previous.markdown : serializeMarkdown(next.doc)
      const updated = { ...previous, state: next, markdown: value }
      current.current.session = updated
      setSession(updated)
      if (value !== previous.markdown) current.current.onChange(value)
    })
    view.current = editor
    return () => {
      editor.destroy()
      view.current = null
    }
  }, [rich])

  useLayoutEffect(() => {
    const input = raw.current
    if (!input) return
    const fit = () => {
      input.style.height = "auto"
      input.style.height = `${input.scrollHeight}px`
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(input.parentElement!)
    return () => observer.disconnect()
  }, [markdown, source, preview])

  function changeSource(value: string) {
    setSession({ mode: "source", state: null, markdown: value, protectedSource: false })
    onChange(value)
  }

  function toggleMode() {
    if (source) {
      setSession(session.state ? { mode: "rich", markdown, state: session.state } : openDocument(markdown))
    } else {
      setSession({ ...session, mode: "source", protectedSource: false })
    }
  }

  function applyFormat(format: Format, prefix: string) {
    const editor = view.current
    if (editor) {
      editor.focus()
      const command = commandFor(format, isActive(editor.state, format))
      command(editor.state, editor.dispatch, editor)
      return
    }
    const input = raw.current
    if (!input) return
    const { selectionStart: start, selectionEnd: end } = input
    const text = input.value.slice(start, end) || "텍스트"
    const suffix = prefix.endsWith(" ") ? "" : prefix
    input.setRangeText(prefix + text + suffix, start, end)
    input.focus()
    input.setSelectionRange(start + prefix.length, start + prefix.length + text.length)
    changeSource(input.value)
  }

  if (preview) return <>{children}</>

  return (
    <div className="post-editor">
      <div role="toolbar" aria-label="본문 서식" className="post-editor-tools flex flex-wrap items-center gap-0.5 border-y py-[5px] mb-2.5">
        {tools.map(({ format, label, Icon, prefix }) => {
          const state = source ? null : session.state
          const active = state ? isActive(state, format) : false
          return (
            <Tooltip key={format}>
              <TooltipTrigger asChild>
                <Button
                  type="button" variant="ghost" size="icon-sm" aria-label={label}
                  data-divider={format === "strong" || format === "bullet_list" || undefined}
                  aria-pressed={active} disabled={!!state && !commandFor(format, active)(state)}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => applyFormat(format, prefix)}
                >
                  <Icon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          )
        })}
        <Button
          type="button" variant="ghost" size="sm" className="ml-auto text-muted-foreground text-[13px] max-sm:px-2"
          aria-label="마크다운 편집 전환" aria-pressed={source} onClick={toggleMode}
        >
          <SquareM /><span className="max-sm:sr-only">{source ? "일반 편집" : "마크다운"}</span>
        </Button>
      </div>
      {source && session.protectedSource && (
        <p role="status" className="mb-3 text-sm text-muted-foreground">
          일반 편집으로 전환하면 일부 서식이 달라질 수 있어 마크다운 원문을 유지합니다.
        </p>
      )}
      {source ? (
        <textarea
          aria-label="마크다운 원문" ref={raw} value={markdown} placeholder="본문을 입력하세요"
          onChange={e => changeSource(e.currentTarget.value)}
          className="block min-h-48 w-full resize-none bg-transparent font-mono text-base leading-7 outline-none md:text-sm"
        />
      ) : <div ref={root} />}
    </div>
  )
}
