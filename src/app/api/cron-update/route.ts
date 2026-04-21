import { NextRequest, NextResponse } from 'next/server'
import { fetchAllRss } from '@/lib/rss'
import { classifyArticles } from '@/lib/classifier'
import { writeCache } from '@/lib/cache'

export const maxDuration = 60

// Vercel Cron: vercel.json 에 매일 오전 7시(KST) 설정
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { articles: raws, warns } = await fetchAllRss()
  if (raws.length === 0) {
    return NextResponse.json({ ok: false, warns })
  }

  const articles = await classifyArticles(raws)
  articles.sort((a, b) => b.relevance - a.relevance)

  const fetchedAt = new Date().toISOString()
  writeCache({ articles, fetchedAt })

  return NextResponse.json({
    ok: true,
    count: articles.length,
    fetchedAt,
    warns,
  })
}
