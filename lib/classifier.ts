import Anthropic from '@anthropic-ai/sdk'
import { Article, RawArticle } from '@/types'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

interface ClassifyResult {
  category: 'risk' | 'eco' | 'tech'
  summary: string
  relevance: number
  tags: string[]
  source: string
}

async function classifyBatch(articles: RawArticle[]): Promise<ClassifyResult[]> {
  const list = articles
    .map((a, i) => `${i + 1}. [힌트: ${a.hintCat}] ${a.title} (출처: ${a.rawSource})`)
    .join('\n')

  const prompt = `당신은 미래·사회 분야 글쓰기를 위한 뉴스 큐레이터입니다.
아래 뉴스 기사를 분석하여 JSON 배열만 반환하세요 (다른 텍스트 없음).

기사 목록:
${list}

각 기사에 대해:
- category: "risk"(위험·지정학·경제위기·사이버·사회갈등·허위정보·핵), "eco"(환경·기후·생태·에너지·탄소), "tech"(AI·기술·과학·혁신·생명공학) 중 하나
- summary: 글쓰기 소재로 활용 가능한 핵심 내용과 함의 2문장. 제목에서 추론 가능한 배경도 포함.
- relevance: 미래 글쓰기 소재로서의 관련성 0.0~1.0 (높을수록 미래적·구조적 함의가 큼)
- tags: 핵심 키워드 2~3개
- source: 출처 언론사명 (간결하게)

JSON 배열만 반환:
[{"category":"...","summary":"...","relevance":0.0,"tags":["..."],"source":"..."}]`

  const res = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = res.content
    .filter(b => b.type === 'text')
    .map(b => b.text)
    .join('')
  const clean = text.replace(/```json|```/g, '').trim()
  return JSON.parse(clean) as ClassifyResult[]
}

export async function classifyArticles(raws: RawArticle[]): Promise<Article[]> {
  const CHUNK = 12
  const chunks: RawArticle[][] = []
  for (let i = 0; i < raws.length; i += CHUNK) {
    chunks.push(raws.slice(i, i + CHUNK))
  }

  const results: Article[] = []
  const fetchedAt = new Date().toISOString()

  for (const chunk of chunks) {
    try {
      const classified = await classifyBatch(chunk)
      classified.forEach((r, i) => {
        const raw = chunk[i]
        if (!raw) return
        results.push({
          ...raw,
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          category: r.category,
          summary: r.summary,
          relevance: r.relevance,
          tags: r.tags || [],
          source: r.source || raw.rawSource,
          fetchedAt,
        })
      })
    } catch (e) {
      console.error('classifyBatch error:', e)
    }
    // rate limit 방지
    await new Promise(r => setTimeout(r, 200))
  }

  return results.filter(a => ['risk', 'eco', 'tech'].includes(a.category))
}
