/**
 * Panel de العلل المرصودة. Port de ui.js:184-228 (renderIllalPanel).
 * Las علل llegan ya ordenadas por `sev` desc desde `engine.detectIllal`.
 * Muestra un resumen por severidad + una card por علة (color por sev).
 */
import type { Illah } from '../../engine'
import styles from './IllalPanel.module.css'

interface IllalPanelProps {
  illal: readonly Illah[]
}

function sevClass(sev: 1 | 2 | 3): 'bad' | 'warn' | 'info' {
  return sev === 3 ? 'bad' : sev === 2 ? 'warn' : 'info'
}

export function IllalPanel({ illal }: IllalPanelProps) {
  if (!illal.length) {
    return (
      <div className={`card ${styles['empty']}`}>
        <span className={styles['emptyIcon']}>✅</span>
        <p style={{ margin: '8px 0', fontWeight: 700, color: 'var(--ok)' }}>لم تُرصد علل ظاهرة</p>
        <p className="muted mini">
          الإسناد يبدو سليماً من الناحية الشكلية — قد تكون هناك علل خفية تحتاج مقارنة بطرق أخرى.
        </p>
      </div>
    )
  }

  const counts = { 1: 0, 2: 0, 3: 0 } as Record<1 | 2 | 3, number>
  for (const il of illal) counts[il.sev] += 1

  return (
    <div>
      <div className={`card ${styles['summary']}`}>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <strong>ملخص العلل:</strong>
          {counts[3] ? <span className="pill bad">قادحة: {counts[3]}</span> : null}
          {counts[2] ? <span className="pill warn">مؤثرة: {counts[2]}</span> : null}
          {counts[1] ? <span className="pill info">محتملة: {counts[1]}</span> : null}
          <span className="mini muted">({illal.length} إجمالاً)</span>
        </div>
      </div>

      {illal.map((il, i) => {
        const cls = sevClass(il.sev)
        return (
          <div key={i} className={`card ${styles['illahCard']} ${styles[cls]}`}>
            <div className={styles['head']}>
              <div className={styles['headLeft']}>
                <span className={styles['icon']}>{il.icon}</span>
                <strong>{il.type}</strong>
                <span className={`pill ${cls}`}>{il.severity}</span>
              </div>
              <span className="mini muted">{il.who}</span>
            </div>
            <p className={`mini ${styles['desc']}`}>{il.desc}</p>
            <p className={`note mini ${styles['remedy']}`}>
              <strong>الحل:</strong> {il.remedy}
            </p>
          </div>
        )
      })}
    </div>
  )
}
