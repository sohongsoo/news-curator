import { Article } from '@/types'
import styles from './NewsCard.module.css'

const CAT_META = {
  risk: { label: '위험', badgeCls: 'badgeRisk', fillCls: 'fillRisk' },
  eco:  { label: '환경·기후·생태', badgeCls: 'badgeEco', fillCls: 'fillEco' },
  tech: { label: '기술', badgeCls: 'badgeTech', fillCls: 'fillTech' },
}

export default function NewsCard({ article: a }: { article: Article }) {
  const meta = CAT_META[a.category] ?? CAT_META.tech
  const pct = Math.round((a.relevance ?? 0.5) * 100)

  return (
    <article className={styles.card}>
      <div className={styles.metaRow}>
        <span className={`${styles.badge} ${styles[meta.badgeCls]}`}>{meta.label}</span>
        <span className={styles.source}>{a.source || a.rawSource}</span>
        <span className={styles.date}>{a.pubDate}</span>
      </div>

      <h2 className={styles.title}>
        <a href={a.url} target="_blank" rel="noopener noreferrer">{a.title}</a>
      </h2>

      <p className={styles.summary}>{a.summary}</p>

      <div className={styles.footer}>
        <div className={styles.relWrap}>
          <span className={styles.relLabel}>관련성</span>
          <div className={styles.relBar}>
            <div
              className={`${styles.relFill} ${styles[meta.fillCls]}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className={styles.relScore}>{pct}</span>
        </div>
        <div className={styles.tags}>
          {(a.tags ?? []).map(t => (
            <span key={t} className={styles.tag}>{t}</span>
          ))}
        </div>
      </div>
    </article>
  )
}
