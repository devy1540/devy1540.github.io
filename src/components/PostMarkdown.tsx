import type { ComponentPropsWithoutRef } from "react"
import { AppLink } from "@/components/AppLink"
import { Button } from "@/components/ui/button"
import { useLanguage, type Language } from "@/i18n"
import { localizePath } from "@/lib/i18n-routing"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import rehypeRaw from "rehype-raw"
import rehypeSlug from "rehype-slug"
import rehypeSanitize from "rehype-sanitize"
import { PostImage } from "@/components/PostImage"
import type { Root, Element, Text } from "hast"
import { MarkdownChart } from "@/components/MarkdownChart"
import { readMarkdownCode } from "@/lib/markdown-code"
import { createRetryableLoader } from "@/lib/async-loader"
import { useDeferredModule } from "@/hooks/useDeferredModule"
import { useNearViewport } from "@/hooks/useNearViewport"
import { PlainCodeBlock } from "@/components/CodeBlockFrame"

/** rehype-raw가 code 블록 안의 <br> 등을 HTML 엘리먼트로 변환하는 것을 원래 텍스트로 복원 */
function rehypeCodeBrFix() {
  return (tree: Root) => {
    ;(function walk(node: Root | Element) {
      if (!("children" in node)) return
      if ((node as Element).tagName === "code") {
        node.children = node.children.map((child) => {
          if (child.type === "element" && (child as Element).tagName === "br") {
            return { type: "text", value: "<br/>" } as Text
          }
          return child
        })
        return
      }
      for (const child of node.children) {
        if (child.type === "element") {
          walk(child as Element)
        }
      }
    })(tree)
  }
}
const loadCodeBlock = createRetryableLoader(() => import("@/components/CodeBlock"))

function localizeMarkdownLink(href: string, language: Language) {
  if (/^\/(posts|tags|series|search|analytics|about)(\/|[?#]|$)/.test(href)) {
    return localizePath(href, language)
  }
  return href
}

function CodeBlockFallback({ children, ...props }: ComponentPropsWithoutRef<"pre">) {
  return <PlainCodeBlock {...props}>{children}</PlainCodeBlock>
}

function MarkdownCodeBlock(props: ComponentPropsWithoutRef<"pre">) {
  const { language, code } = readMarkdownCode(props.children)
  if (language === "chart") return <MarkdownChart key={code} source={code} />
  return <HydratedCodeBlock {...props} />
}

function HydratedCodeBlock(props: ComponentPropsWithoutRef<"pre">) {
  const { ref, nearby } = useNearViewport()
  const { language } = readMarkdownCode(props.children)
  const { value: module, error, retry } = useDeferredModule(loadCodeBlock, nearby || language === "mermaid")
  const { t } = useLanguage()
  if (module) return <div ref={ref}><module.CodeBlock {...props} /></div>
  return (
    <div ref={ref}>
      {error && <div className="not-prose flex flex-wrap items-center gap-3 text-sm text-muted-foreground" role="alert">
        <p>{t.components.codeLoadError}</p>
        <Button variant="outline" size="sm" onClick={retry}>{t.common.retry}</Button>
      </div>}
      <CodeBlockFallback {...props} />
    </div>
  )
}

export function PostMarkdown({ content, language }: { content: string; language: Language }) {
  return (
    <div className="prose prose-neutral dark:prose-invert max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeCodeBrFix, rehypeSanitize, rehypeSlug]}
        components={{
          pre: MarkdownCodeBlock,
          img: PostImage,
          a: ({ href, children, ...props }) => {
            if (href?.startsWith("#")) return <AppLink to={href} preventScrollReset {...props}>{children}</AppLink>
            if (href?.startsWith("/") && !href.startsWith("//")) {
              return <AppLink to={localizeMarkdownLink(href, language)} {...props}>{children}</AppLink>
            }
            return <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
