/**
 * Gauge circular (score ring). Port de ui.js:26 (setGauge) — el `--val` CSS
 * custom property dibuja el conic-gradient; el número se colorea por scoreClass.
 *
 * Accesibilidad: role="meter" con aria-valuenow/min/max (mejora sobre el
 * original que no exponía nada a AT).
 */
import { scoreClass } from '../format'
import styles from './Gauge.module.css'

interface GaugeProps {
  value: number | null
  caption?: string
}

export function Gauge({ value, caption = 'الدرجة' }: GaugeProps) {
  const v = value == null || Number.isNaN(value) ? null : Math.max(0, Math.min(100, value))
  const numClass = v == null ? '' : scoreClass(v)
  return (
    <div
      className={styles['gauge']}
      style={{ ['--val' as string]: v ?? 0 }}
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
