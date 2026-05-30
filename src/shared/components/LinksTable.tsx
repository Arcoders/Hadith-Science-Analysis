/**
 * Tabla de وصلات (links) del isnad. Port de ui.js:82 (renderLinks).
 * Cada وصلة: # / الطالب ← الشيخ / الصيغة / اللقاء / التدليس / الاختلاط / المسافة.
 *
 * `onNarratorClick` es opcional — F9 lo cablea al modal del raوي; en F7 los
 * nombres se muestran sin handler (no-op).
 */
import type { AnalyzedLink, NarratorRecord } from '../../engine'
import { TABAQAT } from '../../engine'
import { gradeClass } from '../format'
import { Pill } from './Pill'
import styles from './LinksTable.module.css'

interface LinksTableProps {
  links: readonly AnalyzedLink[]
  onNarratorClick?: (n: NarratorRecord) => void
}

const MEET_LABEL: Record<AnalyzedLink['meetStatus'], string> = {
  ok: 'لقاء موثوق',
  warn: 'بتحفظ',
  bad: 'لقاء بعيد',
}

function NarratorName({
  n,
  onClick,
}: {
  n: NarratorRecord
  onClick?: ((n: NarratorRecord) => void) | undefined
}) {
  const tab = TABAQAT[n.layer || 0] || ''
  return (
    <>
      {onClick ? (
        <button type="button" className={styles['narratorLink']} onClick={() => onClick(n)}>
          {n.name}
        </button>
      ) : (
        <span style={{ color: 'var(--info)' }}>{n.name}</span>
      )}
      {tab ? <span className={styles['tabaqah']}>{tab}</span> : null}
    </>
  )
}

export function LinksTable({ links, onNarratorClick }: LinksTableProps) {
  return (
    <div className={styles['scroll']}>
      <table className={styles['table']}>
        <thead>
          <tr>
            <th>#</th>
            <th>الطالب ← الشيخ</th>
            <th>الصيغة</th>
            <th>اللقاء</th>
            <th>التدليس</th>
            <th>الاختلاط</th>
            <th>المسافة</th>
          </tr>
        </thead>
        <tbody>
          {links.map((L, i) => (
            <tr key={i}>
              <td className={styles['idx']}>{i + 1}</td>
              <td>
                <NarratorName n={L.student} onClick={onNarratorClick} />
                <span className="muted"> ← </span>
                <NarratorName n={L.teacher} onClick={onNarratorClick} />
                <div className="mini muted" style={{ marginTop: 2 }}>
                  تداخل: {L.overlapYears}سنة • {L.meetNote || ''}
                </div>
                {L.hiddenCut?.hidden ? <Pill tone="warn">{L.hiddenCut.note}</Pill> : null}
              </td>
              <td>
                <Pill>{L.verb}</Pill>
                <br />
                <Pill tone={gradeClass(L.vScore)}>{Math.round(L.vScore * 100)}%</Pill>
              </td>
              <td>
                <Pill tone={L.meetStatus}>{MEET_LABEL[L.meetStatus]}</Pill>
                <div className="mini muted">{Math.round(L.meetProb * 100)}%</div>
              </td>
              <td>
                {L.tadlisIssue === 'bad' ? (
                  <Pill tone="bad">مدلّس+عن (مستوى {L.student.tadlisLevel})</Pill>
                ) : (
                  <Pill tone="ok">لا إشكال</Pill>
                )}
              </td>
              <td>
                {L.ikht === 'warn' ? (
                  <Pill tone="warn">اختلاط {L.ikhtNote ? `· ${L.ikhtNote}` : ''}</Pill>
                ) : (
                  <Pill tone="ok">—</Pill>
                )}
              </td>
              <td>
                {L.distKm != null ? (
                  <Pill tone={L.geoNote === 'info' ? 'info' : L.geoNote}>{L.distKm}كم</Pill>
                ) : (
                  <Pill tone="info">—</Pill>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
