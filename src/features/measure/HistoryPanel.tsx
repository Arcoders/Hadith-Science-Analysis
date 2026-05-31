/**
 * History panel (السجل الأخير). Port of ui.js:425 (renderHistory).
 * Shows the 15 most recent entries; click → loadFromHistory (re-analyzes).
 * The مسح button clears everything.
 */
import { useNavigate } from 'react-router-dom'
import { useAnalysisStore } from '../../store/analysisStore'
import styles from './HistoryPanel.module.css'

function scorePillTone(score: number): string {
  if (score >= 85) return 'ok'
  if (score >= 70) return ''
  if (score >= 55) return 'warn'
  return 'bad'
}

export function HistoryPanel() {
  const navigate = useNavigate()
  const history = useAnalysisStore((s) => s.history)
  const loadFromHistory = useAnalysisStore((s) => s.loadFromHistory)
  const clearAll = useAnalysisStore((s) => s.clearAll)

  if (!history.length) {
    return <p className={`muted mini ${styles['empty']}`}>لا يوجد سجل بعد</p>
  }

  const onSelect = (id: string) => {
    loadFromHistory(id)
    void navigate('/measure')
  }

  return (
    <div>
      {history.slice(0, 15).map((h) => (
        <button key={h.id} type="button" className={styles['item']} onClick={() => onSelect(h.id)}>
          <span className={`pill ${scorePillTone(h.score)} ${styles['score']}`}>{h.score}</span>
          <div className={styles['body']}>
            <div className={`mini ${styles['snippet']}`}>{(h.isnad || '').slice(0, 60)}…</div>
            <div className="mini muted">{h.classify || '—'}</div>
          </div>
        </button>
      ))}
      <div className={`row ${styles['clearRow']}`}>
        <button className="danger btn-sm" onClick={clearAll}>
          مسح السجل
        </button>
      </div>
    </div>
  )
}
