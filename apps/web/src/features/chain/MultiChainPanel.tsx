/**
 * المتابعات/الشواهد panel (F13) + كشف الشذوذ (F14). The user enters
 * 2-3 طرق (إسناد + متن) of the same حديث:
 *   - if the متون AGREE → متابعات/شواهد strengthen (analyzeMultiChain).
 *   - if they DIVERGE → إحداها شاذّة (analyzeVariants).
 */
import { useState } from 'react'
import {
  ENGINE,
  analyzeMultiChain,
  analyzeVariants,
  type MultiChainResult,
  type VariantResult,
} from '../../engine'
import { ClassifyBadge } from '../../shared/components/ClassifyBadge'
import { SectionHeading } from '../../shared/ui'
import { IllalPanel } from '../illal/IllalPanel'
import styles from './MultiChainPanel.module.css'

interface Row {
  isnad: string
  matn: string
}

const EMPTY_ROWS: Row[] = [
  { isnad: '', matn: '' },
  { isnad: '', matn: '' },
  { isnad: '', matn: '' },
]

export function MultiChainPanel() {
  const [rows, setRows] = useState<Row[]>(EMPTY_ROWS)
  const [result, setResult] = useState<MultiChainResult | null>(null)
  const [variants, setVariants] = useState<VariantResult | null>(null)

  const setRow = (i: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))

  const filled = rows.filter((r) => r.isnad.trim()).length

  const run = () => {
    const inputs = rows
      .filter((r) => r.isnad.trim())
      .map((r) => ({ isnad: r.isnad.trim(), matn: r.matn.trim() }))
    setResult(analyzeMultiChain(ENGINE, inputs))
    setVariants(analyzeVariants(ENGINE, inputs))
  }

  return (
    <div className="card">
      <SectionHeading>
        المتابعات والشواهد <span className="mini muted">(قارن طرقاً متعددة)</span>
      </SectionHeading>
      <p className="mini muted" style={{ marginBottom: 10 }}>
        أدخل طريقين أو ثلاثة لنفس الحديث. إن تابع طريقٌ مستقلٌّ روايةً ضعيفةً، ارتقت إلى «حسن
        لغيره».
      </p>

      <div className={styles['inputs']}>
        {rows.map((r, i) => (
          <div key={i} className="grid g2" style={{ gap: 6 }}>
            <textarea
              value={r.isnad}
              onChange={(e) => setRow(i, { isnad: e.target.value })}
              placeholder={`إسناد الطريق ${i + 1}`}
              aria-label={`إسناد الطريق ${i + 1}`}
              style={{ minHeight: 44 }}
            />
            <textarea
              value={r.matn}
              onChange={(e) => setRow(i, { matn: e.target.value })}
              placeholder={`متن الطريق ${i + 1} (اختياري)`}
              aria-label={`متن الطريق ${i + 1}`}
              style={{ minHeight: 44 }}
            />
          </div>
        ))}
      </div>

      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn" onClick={run} disabled={filled < 2}>
          حلّل الطرق
        </button>
        <span className="mini muted">{filled} طريق مُدخل</span>
      </div>

      {result && result.primaryIndex >= 0 ? <Verdict result={result} /> : null}
      {result && result.primaryIndex < 0 ? (
        <p className="mini muted" style={{ marginTop: 10 }}>
          {result.notes[0]}
        </p>
      ) : null}

      {variants && variants.illal.length > 0 ? (
        <div className={`card ${styles['verdict']}`} style={{ borderColor: 'var(--bad)' }}>
          <h3 style={{ marginTop: 0 }}>كشف الشذوذ / مخالفة الثقات</h3>
          {variants.notes.map((n, i) => (
            <p key={i} className="note mini" style={{ marginBottom: 6 }}>
              {n}
            </p>
          ))}
          <IllalPanel illal={variants.illal} />
        </div>
      ) : null}
    </div>
  )
}

function Verdict({ result }: { result: MultiChainResult }) {
  return (
    <div className={`card ${styles['verdict']} ${result.elevated ? styles['elevated'] : ''}`}>
      <div className={styles['gradeRow']}>
        <span className="mini muted">الرتبة الأصلية:</span>
        <ClassifyBadge classify={result.baseGrade} />
        {result.elevated ? (
          <>
            <span className={styles['arrow']}>←</span>
            <ClassifyBadge classify={result.finalGrade} />
          </>
        ) : null}
      </div>

      <div className="mini muted">
        تقوية المتابعات: <strong>{Math.round(result.corroborationBonus * 100)}%</strong>
      </div>
      <div className={styles['bonusBar']}>
        <div
          className={styles['bonusFill']}
          style={{ width: `${Math.round((result.corroborationBonus / 0.15) * 100)}%` }}
        />
      </div>

      {result.corroborators.map((c) => (
        <div key={c.index} className={styles['corrItem']}>
          <span className={`dot ${c.counts ? 'ok' : 'bad'}`} />
          <span>
            الطريق {c.index + 1}:{' '}
            <span className={c.kind === 'غير متعلق' ? 'muted' : 'info'}>{c.kind}</span> — تشابه
            المتن {Math.round(c.matnJaccard * 100)}% · استقلال {Math.round(c.independence * 100)}%
          </span>
        </div>
      ))}

      {result.notes.map((n, i) => (
        <p key={i} className="note mini" style={{ marginTop: 6 }}>
          {n}
        </p>
      ))}
    </div>
  )
}
