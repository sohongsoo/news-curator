import fs from 'fs'
import path from 'path'
import { CachedData } from '@/types'

// Vercel: /tmp 는 쓰기 가능. 로컬 dev는 프로젝트 루트 .cache 폴더 사용
const CACHE_DIR = process.env.VERCEL ? '/tmp' : path.join(process.cwd(), '.cache')
const CACHE_FILE = path.join(CACHE_DIR, 'news-cache.json')
const CACHE_TTL_MS = 23 * 60 * 60 * 1000 // 23시간

function ensureDir() {
  if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true })
}

export function readCache(): CachedData | null {
  try {
    ensureDir()
    if (!fs.existsSync(CACHE_FILE)) return null
    const raw = fs.readFileSync(CACHE_FILE, 'utf-8')
    const data: CachedData = JSON.parse(raw)
    const age = Date.now() - new Date(data.fetchedAt).getTime()
    if (age > CACHE_TTL_MS) return null
    return data
  } catch {
    return null
  }
}

export function writeCache(data: CachedData) {
  try {
    ensureDir()
    fs.writeFileSync(CACHE_FILE, JSON.stringify(data), 'utf-8')
  } catch (e) {
    console.error('Cache write failed:', e)
  }
}

export function cacheAge(fetchedAt: string): string {
  const ms = Date.now() - new Date(fetchedAt).getTime()
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  if (h > 0) return `${h}시간 ${m}분 전`
  return `${m}분 전`
}
