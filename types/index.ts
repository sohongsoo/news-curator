export type Category = 'risk' | 'eco' | 'tech'

export interface RawArticle {
  title: string
  url: string
  pubDate: string
  rawSource: string
  hintCat: Category
}

export interface Article extends RawArticle {
  id: string
  category: Category
  summary: string
  relevance: number
  tags: string[]
  source: string
  fetchedAt: string
}

export interface FetchNewsResponse {
  articles: Article[]
  fetchedAt: string
  stats: {
    total: number
    byCategory: Record<Category, number>
    sources: string[]
  }
}

export interface CachedData {
  articles: Article[]
  fetchedAt: string
}
