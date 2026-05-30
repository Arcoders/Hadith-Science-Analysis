/**
 * KPI strip — متوسط/الأدنى/الأعلى/P25-P75/العيّنة sobre un conjunto de scores.
 * Port de ui.js:62 (updateKPI). El avg se colorea por scoreClass.
 */
import { scoreClass, quantiles } from '../format'
import styles from './KpiStrip.module.css'

interface KpiStripProps {
  scores: readonly number[]
}

function Item({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className={styles['item']}>
      <div className="mini muted">{label}</div>
      <div className={`${styles['big']} ${valueClass ?? ''}`}>{value}</div>
    </div>
  )
}

export function KpiStrip({ scores }: KpiStripProps) {
  if (!scores.length) {
    return (
      <div className={styles['kpi']}>
        <Item label="المتوسط" value="–" />
        <Item label="الأدنى" value="–" />
        <Item label="الأعلى" value="–" />
        <Item label="P25/P75" value="–" />
        <Item label="العيّنة" value="0" />
      </div>
    )
  }
  const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
  const [q1, q3] = quantiles(scores)
  return (
    <div className={styles['kpi']}>
      <Item label="المتوسط" value={String(avg)} valueClass={scoreClass(avg)} />
      <Item label="الأدنى" value={String(Math.min(...scores))} />
      <Item label="الأعلى" value={String(Math.max(...scores))} />
      <Item label="P25/P75" value={`${q1} / ${q3}`} />
      <Item label="العيّنة" value={String(scores.length)} />
    </div>
  )
}
