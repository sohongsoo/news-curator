import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '미래 신호 큐레이터',
  description: '위험 · 환경·기후·생태 · 기술 분야 뉴스 큐레이팅',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}
