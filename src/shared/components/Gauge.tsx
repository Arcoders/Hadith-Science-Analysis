/**
 * المقياس / ختم الدرجة — the verdict "seal": a ring whose filled arc is
 * colored by the grade band (not always green), the score in tabular mono, and
 * the caption in Naskh.
 *
 * Accessibility: role="meter" with aria-valuenow/min/max — DO NOT change these
 * (the e2e flows read `aria-valuenow` and target the meter by `aria-label`).
 */
import { scoreClass, type ColorClass } from '../format'
import styles from './Gauge.module.css'

/** Ring color per score band — mirrors scoreClass thresholds (80/65/45). */
const RING: Record<ColorClass, string> = {
  ok: 'var(--grade-sahih)',
  '': 'var(--grade-hasan)',
  warn: 'var(--grade-daif)',
  bad: 'var(--grade-mawdu)',
}

interface GaugeProps {
  value: number | null
  caption?: string
}

export function Gauge({ value, caption = 'الدرجة' }: GaugeProps) {
  const v = value == null || Number.isNaN(value) ? null : Math.max(0, Math.min(100, value))
  const numClass = v == null ? '' : scoreClass(v)
  const ring = v == null ? 'var(--rule-strong)' : RING[numClass]
  return (
    <div
      className={styles['gauge']}
      style={{ ['--val' as string]: v ?? 0, ['--ring' as string]: ring }}
      role="meter"
      aria-valuenow={v ?? 0}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={v == null ? 'لا توجد قراءة بعد' : `${v} من 100`}
      aria-label={caption}
    >
      <div>
        <div className={`${styles['num']} ${numClass}`}>{v == null ? '–' : v}</div>
        <div className={styles['cap']}>{caption}</div>
      </div>
    </div>
  )
}
