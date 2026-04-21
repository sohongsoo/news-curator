import { NextRequest, NextResponse } from 'next/server'
import { fetchAllRss } from '@/lib/rss'
import { classifyArticles } from '@/lib/classifier'
import { readCache, writeCache } from '@/lib/cache'
import { FetchNewsResponse } from '@/types'

export const maxDuration = 60

export async function GET(req: NextRequest) {
  const force = req.nextUrl.searchParams.get('force') === '1'

  // 캐시 확인
  if (!force) {
    const cached = readCache()
    if (cached) {
      const res: FetchNewsResponse = {
        articles: cached.articles,
        fetchedAt: cached.fetchedAt,
        stats: buildStats(cached.articles),
      }
      return NextResponse.json({ ...res, cached: true })
    }
  }

  // RSS 수집
  const { articles: raws, warns } = await fetchAllRss()
  if (raws.length === 0) {
    return NextResponse.json({ error: 'RSS 수집 실패', warns }, { status: 502 })
  }

  // Claude 분류
  const articles = await classifyArticles(raws)
  articles.sort((a, b) => b.relevance - a.relevance)

  const fetchedAt = new Date().toISOString()
  writeCache({ articles, fetchedAt })

  const res: FetchNewsResponse = {
    articles,
    fetchedAt,
    stats: buildStats(articles),
  }
  return NextResponse.json({ ...res, warns, cached: false })
}

function buildStats(articles: FetchNewsResponse['articles']) {
  const byCategory = { risk: 0, eco: 0, tech: 0 }
  const srcSet = new Set<string>()
  for (const a of articles) {
    byCategory[a.category] = (byCategory[a.category] || 0) + 1
    if (a.source) srcSet.add(a.source)
  }
  return {
    total: articles.length,
    byCategory,
    sources: Array.from(srcSet).slice(0, 6),
  }
}
