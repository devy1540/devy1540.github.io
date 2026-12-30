export interface WriterDraft {
  id: string
  revision: number
  title: string
  date: string
  tags: string[]
  markdown: string
  slug: string
  description: string
}

export interface LocalPost {
  id: string
  slug: string
  raw: string
}
