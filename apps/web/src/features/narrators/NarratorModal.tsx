/**
 * راوي detail modal. Port of ui.js:280-362 (showNarratorModal) +
 * sources section (the plan's academic traceability: source.work + vol + page).
 *
 * Rendered once in the Layout; reads the selected راوي from the uiStore.
 */
import { Library } from 'lucide-react'
import type { NarratorRecord, NarratorSource } from '../../engine'
import { TABAQAT } from '../../engine'
import { Modal } from '../../shared/components/Modal'
import { gradeClass, pct } from '../../shared/format'
import { useUiStore } from '../../store/uiStore'
import styles from './NarratorModal.module.css'

const SOURCE_LABEL: Record<NarratorSource['work'], string> = {
  taqrib: 'تقريب التهذيب',
  kashif: 'الكاشف',
  tahdhib: 'تهذيب التهذيب',
  jarh: 'الجرح والتعديل',
  mizan: 'ميزان الاعتدال',
  siyar: 'سير أعلام النبلاء',
  lisan: 'لسان الميزان',
  other: 'مصدر آخر',
}

function sourceText(s: NarratorSource): string {
  const parts: string[] = [SOURCE_LABEL[s.work] ?? 'مصدر آخر']
  if (s.volume != null) parts.push(`ج${s.volume}`)
  if (s.page != null) parts.push(`ص${s.page}`)
  if (s.entry != null) parts.push(`ترجمة ${s.entry}`)
  if (s.note) parts.push(s.note)
  return parts.join(' • ')
}

export function NarratorModal() {
  const narrator = useUiStore((s) => s.narratorModal)
  const close = useUiStore((s) => s.closeNarrator)

  return (
    <Modal open={narrator != null} onClose={close} labelledBy="narrator-modal-title">
      {narrator ? <NarratorBody n={narrator} /> : null}
    </Modal>
  )
}

function NarratorBody({ n }: { n: NarratorRecord }) {
  const gv = n.gradeValue ?? 0.5
  const cls = gradeClass(gv)
  const tab = TABAQAT[n.layer || 0] || ''

  return (
    <>
      <div className={styles['header']}>
        <div className={`${styles['avatar']} ${styles[cls]}`}>{n.name.charAt(0)}</div>
        <div>
          <h2 id="narrator-modal-title" className={styles['title']}>
            {n.name}
          </h2>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {tab ? <span className="tabaqah">{tab}</span> : null}
            <span className={`pill ${cls}`}>{n.gradeText || '—'}</span>
            {n.city ? <span className="pill info">{n.city}</span> : null}
            {n.mudallis ? <span className="pill warn">مدلّس مستوى {n.tadlisLevel}</span> : null}
          </div>
        </div>
      </div>

      <div className="grid g2" style={{ gap: 10, marginBottom: 12 }}>
        <div className={`card ${styles['smallCard']}`}>
          <div className="mini muted">الميلاد والوفاة</div>
          <div style={{ marginTop: 4 }}>
            {n.birth != null ? `${n.birth} هـ` : '—'} — {n.death != null ? `${n.death} هـ` : '—'}
          </div>
        </div>
        <div className={`card ${styles['smallCard']}`}>
          <div className="mini muted">درجة الثقة المرجّحة</div>
          <div style={{ marginTop: 6 }}>
            <div className="progress">
              <div style={{ width: pct(gv) }} />
            </div>
            <div className="mini" style={{ marginTop: 3, color: `var(--${cls}-fg)` }}>
              {pct(gv)}
            </div>
          </div>
        </div>
      </div>

      {n.ikhtilat ? (
        <div
          className={`card ${styles['smallCard']}`}
          style={{ marginBottom: 10, borderColor: 'var(--warn)' }}
        >
          <div className="mini muted">الاختلاط</div>
          <span className="pill warn" style={{ marginTop: 4, display: 'inline-block' }}>
            اختلط سنة {n.ikhtilat}هـ
          </span>
        </div>
      ) : null}

      <div className={`card ${styles['smallCard']}`} style={{ marginBottom: 10 }}>
        <div className="mini muted" style={{ marginBottom: 8 }}>
          أقوال النقاد — الجرح والتعديل
        </div>
        {n.critiques?.length ? (
          <div style={{ overflowX: 'auto' }}>
            <table className={`table ${styles['critTable']}`}>
              <thead>
                <tr>
                  <th>الناقد</th>
                  <th>القول</th>
                  <th>الدرجة</th>
                </tr>
              </thead>
              <tbody>
                {n.critiques.map((c, i) => (
                  <tr key={i}>
                    <td className={styles['scholar']}>{c.scholar}</td>
                    <td className={styles['opinion']}>&quot;{c.opinion}&quot;</td>
                    <td>
                      <span className={`pill ${gradeClass(c.grade)}`}>{pct(c.grade)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted mini">لا تتوفر أقوال نقاد</p>
        )}
      </div>

      <div className="grid g2" style={{ gap: 10, marginBottom: n.sources?.length ? 10 : 0 }}>
        <div className={`card ${styles['smallCard']}`}>
          <div className="mini muted">مشايخ معروفون</div>
          <div className={`mini ${styles['relList']}`}>{n.teachers?.join('، ') || '—'}</div>
        </div>
        <div className={`card ${styles['smallCard']}`}>
          <div className="mini muted">تلاميذ معروفون</div>
          <div className={`mini ${styles['relList']}`}>{n.students?.join('، ') || '—'}</div>
        </div>
      </div>

      {n.sources?.length ? (
        <div className={`card ${styles['smallCard']}`}>
          <div className="mini muted">المصادر — للتحقق الأكاديمي</div>
          {n.sources.map((s, i) => (
            <div key={i} className={`mini ${styles['sourceItem']} row`} style={{ gap: 6 }}>
              <Library size={13} aria-hidden="true" style={{ flexShrink: 0, opacity: 0.7 }} />
              <span>{sourceText(s)}</span>
            </div>
          ))}
        </div>
      ) : null}
    </>
  )
}
