export type ArticleRef = { language: "ko" | "en"; slug: string }

export interface ArticleSource extends ArticleRef {
  sha: string
  header: string
  ending: string
  series?: string
  seriesOrder?: number
}

export interface WriterDraft {
  id: string
  revision: number
  title: string
  date: string
  tags: string[]
  markdown: string
  slug: string
  description: string
  source?: ArticleSource
  publication?: Publication
}

export interface Publication {
  slug: string
  url: string
  merged: boolean
  autoMerge: boolean
  sha: string
}

export interface LocalPost extends ArticleRef {
  id: string
  raw: string
}
