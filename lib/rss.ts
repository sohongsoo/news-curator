import { Category, RawArticle } from '@/types'

const RSS_QUERIES: { cat: Category; q: string }[] = [
  { cat: 'risk', q: '지정학 위기 분쟁 사이버보안 경제위기' },
  { cat: 'risk', q: '글로벌위험 허위정보 핵 AI위험 사회갈등' },
  { cat: 'eco',  q: '기후변화 탄소중립 환경오염 생태계' },
  { cat: 'eco',  q: '재생에너지 생물다양성 탄소배출 녹색전환' },
  { cat: 'tech', q: '인공지능 AI 기술혁신 자동화 로봇' },
  { cat: 'tech', q: '양자컴퓨터 반도체 우주기술 생명공학 기술비평' },
]

function gnRssUrl(q: string) {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=ko&gl=KR&ceid=KR:ko`
}

function parseXml(xml: string): RawArticle[] {
  // Node.js 환경: 정규식으로 파싱 (DOMParser 없음)
  const items: RawArticle[] = []
  const itemRegex = /<item>([\s\S]*?)<\/item>/g
  let match
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1]
    const title = (/<title><!\[CDATA\[(.*?)\]\]><\/title>/.exec(block) ||
                   /<title>(.*?)<\/title>/.exec(block))?.[1] ?? ''
    const link  = (/<link>(.*?)<\/link>/.exec(block) ||
                   /<guid[^>]*>(.*?)<\/guid>/.exec(block))?.[1] ?? '#'
    const pubDate = /<pubDate>(.*?)<\/pubDate>/.exec(block)?.[1] ?? ''
    const source  = (/<source[^>]*>(.*?)<\/source>/.exec(block))?.[1] ?? ''

    const cleanTitle = title
      .replace(/\s*-\s*[^-]+$/, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim()

    const d = pubDate
      ? new Date(pubDate).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })
      : ''

    if (cleanTitle.length > 5) {
      items.push({ title: cleanTitle, url: link, pubDate: d, rawSource: source, hintCat: 'tech' })
    }
  }
  return items
}

export async function fetchAllRss(): Promise<{ articles: RawArticle[]; warns: string[] }> {
  const all: RawArticle[] = []
  const warns: string[] = []

  await Promise.allSettled(
    RSS_QUERIES.map(async (query) => {
      const url = gnRssUrl(query.q)
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          signal: AbortSignal.timeout(10000),
          next: { revalidate: 0 },
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const xml = await res.text()
        const items = parseXml(xml).slice(0, 8).map(a => ({ ...a, hintCat: query.cat }))
        all.push(...items)
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e)
        warns.push(`"${query.q.split(' ')[0]}" 쿼리 실패: ${msg}`)
      }
    })
  )

  // 제목 기준 중복 제거
  const seen = new Set<string>()
  const deduped = all.filter(a => {
    const key = a.title.slice(0, 25)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  return { articles: deduped, warns }
}
