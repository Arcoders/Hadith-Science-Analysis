/**
 * Visualización de las 5 dimensiones del breakdown (meet/rijal/isnad/matn/extras)
 * como progress bars. Port de ui.js:164 (renderWeightsViz).
 */
import type { Breakdown } from '../../engine'
import { pct } from '../format'
import styles from './WeightsViz.module.css'

interface WeightsVizProps {
  breakdown: Breakdown
}

export function WeightsViz({ breakdown }: WeightsVizProps) {
  const items: { k: string; v: number }[] = [
    { k: 'w₁ اللقاء / الاتصال', v: breakdown.meet },
    { k: 'w₂ جودة الرجال', v: breakdown.rijalScore },
    { k: 'w₃ سلامة الصيغ', v: breakdown.isnadIntegrity },
    { k: 'w₄ سلامة المتن', v: breakdown.mScore },
    { k: 'w₅ عوامل إضافية', v: breakdown.extras },
  ]
  return (
    <div className="grid g3">
      {items.map((it) => (
        <div key={it.k} className={styles['row']}>
          <div className={`mini muted ${styles['label']}`}>
            {it.k} — <strong>{pct(it.v)}</strong>
          </div>
          <div className={styles['progress']}>
            <div className={styles['fill']} style={{ width: pct(it.v) }} />
          </div>
        </div>
      ))}
    </div>
  )
}
