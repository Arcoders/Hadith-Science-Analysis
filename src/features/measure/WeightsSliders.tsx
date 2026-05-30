/**
 * Sliders de los 5 pesos w₁…w₅ (escala 0-100 cada uno). Port de app.js:63-76.
 *
 * Los sliders son independientes; el ENGINE normaliza a suma=1 internamente
 * (vía store.setWeights → ENGINE.setWeights). El display muestra la suma cruda
 * (puede ≠ 100%), igual que el original. Mover un slider re-evalúa el análisis
 * activo (recompute con links cacheados, sin re-correr el matcher).
 */
import type { Weights } from '../../engine'
import { useAnalysisStore } from '../../store/analysisStore'
import styles from './WeightsSliders.module.css'

const ROWS: { key: keyof Weights; label: string }[] = [
  { key: 'w1', label: 'اتصال اللقاء w₁' },
  { key: 'w2', label: 'جودة الرجال w₂' },
  { key: 'w3', label: 'سلامة الصيغ w₃' },
  { key: 'w4', label: 'سلامة المتن w₄' },
  { key: 'w5', label: 'عوامل إضافية w₅' },
]

export function WeightsSliders() {
  const weights = useAnalysisStore((s) => s.weights)
  const setWeights = useAnalysisStore((s) => s.setWeights)

  const sum = Math.round(weights.w1 + weights.w2 + weights.w3 + weights.w4 + weights.w5)

  const onChange = (key: keyof Weights, value: number) => {
    setWeights({ ...weights, [key]: value })
  }

  return (
    <div className={styles['weights']}>
      {ROWS.map((r) => (
        <Row
          key={r.key}
          label={r.label}
          value={weights[r.key]}
          onChange={(v) => onChange(r.key, v)}
        />
      ))}
      <div className="mini muted">المجموع</div>
      <div className="mini muted" data-testid="weights-sum">
        {sum}%
      </div>
    </div>
  )
}

function Row({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <>
      <label className="mini">{label}</label>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </>
  )
}
