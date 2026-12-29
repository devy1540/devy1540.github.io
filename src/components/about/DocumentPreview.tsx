import { useState } from "react"
import { ChevronLeft, ChevronRight, Download, FileText, Files } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useLanguage } from "@/i18n"

const documents = {
  resume: { ko: "이력서", en: "Resume", pages: 2, Icon: FileText },
  portfolio: { ko: "포트폴리오", en: "Portfolio", pages: 20, Icon: Files },
}

export function DocumentPreview({ type }: { type: keyof typeof documents }) {
  const { language } = useLanguage()
  const ko = language === "ko"
  const doc = documents[type]
  const { Icon, pages } = doc
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(false)
  const number = String(page).padStart(String(pages).length, "0")
  const base = "/about-documents/" + type
  const title = doc[language] + (ko ? " PDF" : " PDF (KO)")
  return (
    <Dialog onOpenChange={open => { if (open) { setPage(1); setZoom(false) } }}>
      <DialogTrigger asChild>
        <Button size="sm" variant={type === "resume" ? "default" : "outline"} className="text-[13px] max-sm:px-2 max-sm:text-xs">
          <Icon />{title}
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[94dvh] flex-col gap-3 overflow-hidden p-3 sm:max-w-[780px] sm:p-5" aria-describedby={undefined}>
        <DialogTitle className="flex items-center gap-2 pr-10 text-base">
          {title}
          <Button asChild variant="outline" size="sm" className="ml-auto">
            <a href={base + ".pdf"} download={"윤혁준_" + doc.ko + ".pdf"}><Download />{ko ? "저장" : "Save"}</a>
          </Button>
        </DialogTitle>
        <div key={page} className="min-h-0 overflow-auto rounded-md bg-muted p-1 sm:p-3">
          <button type="button" className={zoom ? "block w-[1220px] cursor-zoom-out" : "block w-full cursor-zoom-in"}
            aria-label={zoom ? (ko ? "축소" : "Zoom out") : (ko ? "확대" : "Zoom in")} onClick={() => setZoom(!zoom)}>
            <img className="mx-auto aspect-[210/297] w-full bg-white shadow-sm" src={base + "-" + number + ".png"} alt={title + " · " + page} />
          </button>
        </div>
        <div className="flex items-center justify-center gap-4">
          <Button size="icon-sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label={ko ? "이전 쪽" : "Previous page"}><ChevronLeft /></Button>
          <span aria-live="polite" className="text-sm tabular-nums">{page} / {pages}</span>
          <Button size="icon-sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label={ko ? "다음 쪽" : "Next page"}><ChevronRight /></Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
