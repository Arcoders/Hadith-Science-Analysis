/**
 * Histograma de scores en 10 bins (0-9,10-19,…,90-100). Port de ui.js:35
 * (renderHist) — incluye el color-coding por bin (ok/neutral/warn/bad).
 */
import styles from './Histogram.module.css'

interface HistogramProps {
  values: readonly number[]
}

const BIN_COUNT = 10

function binColor(i: number): string | undefined {
  // ui.js:45 — i>=8 ok, i>=6 neutral, i>=4 warn, else bad.
  if (i >= 8) return 'var(--ok)'
  if (i >= 6) return undefined // gradiente por defecto
  if (i >= 4) return 'var(--warn)'
  return 'var(--bad)'
}

export function Histogram({ values }: HistogramProps) {
  const bins = Array.from({ length: BIN_COUNT }, () => 0)
  for (const v of values) {
    const i = Math.max(0, Math.min(BIN_COUNT - 1, Math.floor(v / 10)))
    bins[i]! += 1
  }
  const max = Math.max(...bins, 0)
  return (
    <div className={styles['hist']} role="img" aria-label="توزيع الدرجات">
      {bins.map((b, i) => {
        const bg = binColor(i)
        return (
          <div
            key={i}
            className={styles['bar']}
            style={{
              height: `${max ? (b / max) * 100 : 0}%`,
              ...(bg ? { background: bg } : {}),
            }}
            title={`${i * 10}–${i * 10 + 9}: ${b} حالة`}
          />
        )
      })}
    </div>
  )
}
