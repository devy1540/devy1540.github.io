export interface WriterDraft {
  id: string
  revision: number
  title: string
  date: string
  tags: string[]
  markdown: string
  slug: string
  description: string
  publication?: Publication
}

export interface Publication {
  slug: string
  url: string
  merged: boolean
  autoMerge: boolean
  sha: string
}

export interface LocalPost {
  id: string
  slug: string
  raw: string
}
