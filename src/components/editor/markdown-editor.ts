import { baseKeymap, chainCommands, lift, newlineInCode, setBlockType, toggleMark, wrapIn } from "prosemirror-commands"
import { history, redo, undo } from "prosemirror-history"
import { keymap } from "prosemirror-keymap"
import { defaultMarkdownParser, defaultMarkdownSerializer, schema } from "prosemirror-markdown"
import type { Node } from "prosemirror-model"
import { liftListItem, splitListItem, wrapInList } from "prosemirror-schema-list"
import { EditorState, type Command } from "prosemirror-state"
import { Decoration, DecorationSet, EditorView } from "prosemirror-view"

const { nodes, marks } = schema

// 한 번은 줄바꿈, 연속 두 번은 새 문단. 새 줄에는 앞 문장의 강조를 이어 붙이지 않는다.
function breakLine(soft: boolean): Command {
  return (state, dispatch) => {
    const { $from, $to, empty } = state.selection
    if ($from.parent.type !== nodes.paragraph || !$from.sameParent($to)) return false
    if (!soft && ($from.depth !== 1 || !$from.parent.content.size)) return false
    const tr = state.tr
    if (!soft && empty && $from.nodeBefore?.type === nodes.hard_break) {
      tr.delete($from.pos - 1, $from.pos).split($from.pos - 1)
    } else {
      tr.replaceSelectionWith(nodes.hard_break.create(), false)
    }
    dispatch?.(tr.setStoredMarks([]).scrollIntoView())
    return true
  }
}

const enter = chainCommands(newlineInCode, splitListItem(nodes.list_item), breakLine(false), baseKeymap.Enter!)
const shiftEnter = chainCommands(newlineInCode, breakLine(true), baseKeymap.Enter!)
const plugins = [
  history(),
  keymap({
    Enter: enter,
    "Shift-Enter": shiftEnter,
    "Mod-b": toggleMark(marks.strong),
    "Mod-i": toggleMark(marks.em),
    "Mod-z": undo,
    "Shift-Mod-z": redo,
    "Mod-y": redo,
  }),
  keymap(baseKeymap),
]

export type Format = "heading" | "strong" | "em" | "bullet_list" | "blockquote" | "code"

export function isActive(state: EditorState, format: Format) {
  const { $from, from, to, empty } = state.selection
  if (format === "heading") return $from.parent.type === nodes.heading && $from.parent.attrs.level === 2
  if (format === "bullet_list" || format === "blockquote") {
    for (let depth = $from.depth; depth > 0; depth--) {
      if ($from.node(depth).type === nodes[format]) return true
    }
    return false
  }
  const mark = marks[format]
  return empty ? !!mark.isInSet(state.storedMarks ?? $from.marks()) : state.doc.rangeHasMark(from, to, mark)
}

export function commandFor(format: Format, active: boolean): Command {
  switch (format) {
    case "heading": return active ? setBlockType(nodes.paragraph) : setBlockType(nodes.heading, { level: 2 })
    case "bullet_list": return active ? liftListItem(nodes.list_item) : wrapInList(nodes.bullet_list)
    case "blockquote": return active ? lift : wrapIn(nodes.blockquote)
    default: return toggleMark(marks[format])
  }
}

export function serializeMarkdown(doc: Node) {
  return defaultMarkdownSerializer.serialize(doc)
}

// CommonMark가 표, HTML, 각주 등 원문을 바꾸는 경우 원문 모드에서만 편집한다.
export function parseEditorState(markdown: string) {
  const doc = defaultMarkdownParser.parse(markdown)
  const normalize = (text: string) => text.replace(/\r\n/g, "\n").trimEnd().replace(/^( *)[-+] /gm, "$1* ")
  if (normalize(serializeMarkdown(doc)) !== normalize(markdown)) return null
  let containsHtml = false
  doc.descendants(node => {
    if (node.type === nodes.code_block) return false
    if (node.isText && !marks.code.isInSet(node.marks) && /<(?:\/?[a-z][\w:-]*(?:\s[^>]*)?\/?|!--[^>]*--)>/i.test(node.text!)) {
      containsHtml = true
    }
  })
  return containsHtml ? null : EditorState.create({ doc, plugins })
}

function headingIds(state: EditorState) {
  const headings: Decoration[] = []
  state.doc.descendants((node, pos) => {
    if (node.type === nodes.heading && [2, 3].includes(node.attrs.level) && node.textContent.trim()) {
      headings.push(Decoration.node(pos, pos + node.nodeSize, { id: `editor-heading-${headings.length + 1}` }))
    }
  })
  return DecorationSet.create(state.doc, headings)
}

export function mountEditor(element: HTMLElement, state: EditorState, onUpdate: (state: EditorState) => void) {
  const editor = new EditorView(element, {
    state,
    attributes: ({ doc }) => ({
      class: "prose prose-neutral dark:prose-invert max-w-none",
      role: "textbox",
      "aria-multiline": "true",
      "aria-label": "글 본문",
      "aria-placeholder": "본문을 입력하세요",
      "data-empty": String(doc.childCount === 1 && doc.firstChild?.type === nodes.paragraph && !doc.firstChild.content.size),
    }),
    decorations: headingIds,
    handleDOMEvents: {
      beforeinput(view, event) {
        if (view.composing || event.isComposing || !event.cancelable) return false
        if (event.inputType !== "insertParagraph" && event.inputType !== "insertLineBreak") return false
        const command = event.inputType === "insertParagraph" ? enter : shiftEnter
        const handled = command(view.state, view.dispatch, view)
        if (handled) event.preventDefault()
        return handled
      },
      paste(view, event) {
        event.preventDefault()
        const text = event.clipboardData?.getData("text/plain")
        if (text) view.pasteText(text)
        return true
      },
    },
    handleDrop: () => true,
    nodeViews: {
      image(node) {
        const dom = document.createElement("span")
        dom.textContent = node.attrs.alt || "이미지"
        return { dom }
      },
    },
    markViews: {
      link() {
        const dom = document.createElement("span")
        dom.className = "underline"
        return { dom, contentDOM: dom }
      },
    },
    dispatchTransaction(transaction) {
      const next = editor.state.apply(transaction)
      editor.updateState(next)
      onUpdate(next)
    },
  })
  return editor
}
