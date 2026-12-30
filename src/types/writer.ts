export type ArticleRef = { language: "ko" | "en"; slug: string }
export interface DeleteTarget extends ArticleRef {
  title: string
  sha: string
}

export type DeleteResult = { deleted: true } | Pick<Publication, "url" | "merged" | "autoMerge">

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

export type LocalEntry = LocalPost | (ArticleRef & { deleted: true })
