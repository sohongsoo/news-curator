'use client'

import { useState, useEffect, useCallback } from 'react'
import { Article, Category, FetchNewsResponse } from '@/types'
import NewsCard from './components/NewsCard'
import styles from './page.module.css'

const TABS: { cat: Category | 'all'; label: string }[] = [
  { cat: 'all', label: '전체' },
  { cat: 'risk', label: '위험' },
  { cat: 'eco', label: '환경·기후·생태' },
  { cat: 'tech', label: '기술' },
]

export default function Home() {
  const [articles, setArticles] = useState<Article[]>([])
  const [filtered, setFiltered] = useState<Article[]>([])
  const [tab, setTab] = useState<Category | 'all'>('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<'relevance' | 'date'>('relevance')
  const [loading, setLoading] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState('')
  const [fetchedAt, setFetchedAt] = useState('')
  const [cached, setCached] = useState(false)
  const [warn, setWarn] = useState('')
  const [counts, setCounts] = useState({ all: 0, risk: 0, eco: 0, tech: 0 })

  const filter = useCallback((arts: Article[], t: Category | 'all', q: string, s: string) => {
    let list = arts.filter(a => {
      if (t !== 'all' && a.category !== t) return false
      if (q && !a.title.includes(q) && !a.summary.includes(q)) return false
      return true
    })
    if (s === 'date') list = [...list].sort((a, b) => b.pubDate > a.pubDate ? 1 : -1)
    setFiltered(list)
  }, [])

  useEffect(() => { filter(articles, tab, search, sort) }, [articles, tab, search, sort, filter])

  useEffect(() => {
    setCounts({
      all: articles.length,
      risk: articles.filter(a => a.category === 'risk').length,
      eco: articles.filter(a => a.category === 'eco').length,
      tech: articles.filter(a => a.category === 'tech').length,
    })
  }, [articles])

  const fetchNews = useCallback(async (force = false) => {
    setLoading(true)
    setWarn('')
    setLoadingMsg('Google News RSS 수집 중...')
    try {
      const url = `/api/fetch-news${force ? '?force=1' : ''}`
      const res = await fetch(url)
      setLoadingMsg('AI 분류·요약 중...')
      const data: FetchNewsResponse & { cached?: boolean; warns?: string[] } = await res.json()
      if (!res.ok) { setWarn((data as { error?: string }).error || '오류 발생'); return }
      setArticles(data.articles)
      setFetchedAt(data.fetchedAt)
      setCached(!!data.cached)
      if (data.warns?.length) setWarn(data.warns[0])
    } catch (e) {
      setWarn('네트워크 오류가 발생했습니다.')
    } finally {
      setLoading(false)
      setLoadingMsg('')
    }
  }, [])

  // 첫 로드시 캐시된 데이터 자동 로드
  useEffect(() => { fetchNews(false) }, [fetchNews])

  const timeAgo = (iso: string) => {
    const ms = Date.now() - new Date(iso).getTime()
    const h = Math.floor(ms / 3600000)
    const m = Math.floor((ms % 3600000) / 60000)
    return h > 0 ? `${h}시간 ${m}분 전` : `${m}분 전`
  }

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>미래 신호 큐레이터</h1>
          <p className={styles.subtitle}>
            {fetchedAt
              ? `${cached ? '캐시' : '업데이트'} ${timeAgo(fetchedAt)} · Google News RSS 실제 기사 ${articles.length}건`
              : '글쓰기 소재 발굴을 위한 뉴스 큐레이팅'}
          </p>
        </div>
        <button
          className={styles.refreshBtn}
          onClick={() => fetchNews(true)}
          disabled={loading}
        >
          {loading ? loadingMsg || '로딩 중...' : '↻ 새로고침'}
        </button>
      </header>

      {warn && <div className={styles.warn}>{warn}</div>}

      {loading && (
        <div className={styles.loadingBar}>
          <div className={styles.loadingFill} />
        </div>
      )}

      <nav className={styles.tabs}>
        {TABS.map(({ cat, label }) => (
          <button
            key={cat}
            className={`${styles.tab} ${tab === cat ? styles.tabActive : ''}`}
            onClick={() => setTab(cat)}
          >
            {cat !== 'all' && <span className={`${styles.dot} ${styles[`dot_${cat}`]}`} />}
            {label}
            <span className={styles.chip}>{counts[cat]}</span>
          </button>
        ))}
      </nav>

      <div className={styles.controls}>
        <div className={styles.searchWrap}>
          <span className={styles.searchIcon}>⌕</span>
          <input
            type="text"
            placeholder="기사 검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        <select
          value={sort}
          onChange={e => setSort(e.target.value as 'relevance' | 'date')}
          className={styles.sortSelect}
        >
          <option value="relevance">관련성 순</option>
          <option value="date">최신순</option>
        </select>
      </div>

      {loading && articles.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.spinner} />
          <p>{loadingMsg}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className={styles.emptyState}>
          <p>표시할 기사가 없습니다</p>
        </div>
      ) : (
        <div className={styles.list}>
          {filtered.map(a => <NewsCard key={a.id} article={a} />)}
        </div>
      )}
    </main>
  )
}
