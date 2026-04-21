# 미래 신호 큐레이터

Google News RSS → Claude AI 분류·요약 기반 뉴스 큐레이팅 앱  
위험 / 환경·기후·생태 / 기술 세 카테고리, 매일 자동 업데이트

---

## 로컬 실행

```bash
# 1. 의존성 설치
npm install

# 2. 환경변수 설정
cp .env.local.example .env.local
# .env.local 파일을 열고 ANTHROPIC_API_KEY 입력

# 3. 개발 서버 실행
npm run dev
# → http://localhost:3000
```

---

## Vercel 배포 (무료)

```bash
# 1. Vercel CLI 설치
npm i -g vercel

# 2. 배포
vercel

# 3. 환경변수 등록 (Vercel 대시보드 또는 CLI)
vercel env add ANTHROPIC_API_KEY
vercel env add CRON_SECRET
```

Vercel 대시보드 → Settings → Environment Variables 에서도 추가 가능.

---

## 자동 업데이트 (Vercel Cron)

`vercel.json`에 설정된 크론:
```json
{ "path": "/api/cron-update", "schedule": "0 22 * * *" }
```
- UTC 22:00 = KST 07:00 매일 아침 자동 실행
- Vercel Hobby 플랜은 크론 1개 무료 지원

크론 호출 시 `Authorization: Bearer {CRON_SECRET}` 헤더 필요.

---

## API 엔드포인트

| 경로 | 설명 |
|------|------|
| `GET /api/fetch-news` | 캐시 우선 반환 (23시간 TTL) |
| `GET /api/fetch-news?force=1` | 강제 새로고침 |
| `GET /api/cron-update` | 크론용 자동 업데이트 (인증 필요) |

---

## 구조

```
src/app/
  page.tsx                 메인 UI
  components/
    NewsCard.tsx           기사 카드 컴포넌트
    NewsCard.module.css
  api/
    fetch-news/route.ts    뉴스 수집·분류 API
    cron-update/route.ts   크론 자동 업데이트
lib/
  rss.ts                   Google News RSS 파싱
  classifier.ts            Claude API 분류·요약
  cache.ts                 파일 기반 캐시 (/tmp)
types/index.ts             TypeScript 타입 정의
vercel.json                크론 스케줄 설정
```

---

## RSS 쿼리 커스터마이징

`lib/rss.ts`의 `RSS_QUERIES` 배열을 수정해 키워드를 바꿀 수 있습니다.

```typescript
const RSS_QUERIES = [
  { cat: 'risk', q: '원하는 키워드 공백으로 구분' },
  ...
]
```

## Claude 프롬프트 튜닝

`lib/classifier.ts`의 `classifyBatch` 함수 내 `prompt` 문자열을 수정해
요약 스타일, 카테고리 기준, 관련성 판단 기준을 조절할 수 있습니다.
