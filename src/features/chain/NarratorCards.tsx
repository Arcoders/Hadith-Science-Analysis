/**
 * بطاقات الرواة. Port de visualizer.js:353-386 (drawNarratorCards).
 * Cada card: avatar (índice), nombre, طبقة/ciudad/وفاة, درجة %, أول نقد, مدلّس.
 */
import type { AnalyzedLink, NarratorRecord } from '../../engine'
import { TABAQAT } from '../../engine'
import { chainNodes } from './chainColors'
import styles from './NarratorCards.module.css'

interface NarratorCardsProps {
  links: readonly AnalyzedLink[]
  onNarratorClick?: ((n: NarratorRecord) => void) | undefined
}

function avatarClass(gv: number): 'ok' | 'warn' | 'bad' {
  return gv >= 0.85 ? 'ok' : gv >= 0.65 ? 'warn' : 'bad'
}

export function NarratorCards({ links, onNarratorClick }: NarratorCardsProps) {
  const nodes = chainNodes(links)
  if (!nodes.length) return null

  return (
    <div className={styles['grid']}>
      {nodes.map((n, i) => {
        const gv = n.gradeValue ?? 0.5
        const pctv = Math.round(gv * 100)
        const cls = avatarClass(gv)
        const tab = TABAQAT[n.layer || 0] || ''
        const top = n.critiques?.[0]
        const metaParts = [tab, n.city ? `• ${n.city}` : '', n.death ? `• ت ${n.death}هـ` : '']
          .filter(Boolean)
          .join(' ')

        return (
          <button
            key={i}
            type="button"
            className={styles['card']}
            onClick={onNarratorClick ? () => onNarratorClick(n) : undefined}
          >
            <div className={styles['head']}>
              <div className={`${styles['avatar']} ${styles[cls]}`}>{i + 1}</div>
              <div>
                <div className={styles['name']}>{n.name}</div>
                <div className="mini muted">{metaParts}</div>
              </div>
              <span className={`pill ${cls} ${styles['pctPill']}`}>{pctv}%</span>
            </div>
            <div className="mini muted">{n.gradeText || '—'}</div>
            {top ? (
              <div className={`mini ${styles['critique']}`}>
                «{top.opinion.slice(0, 70)}» — {top.scholar}
              </div>
            ) : null}
            {n.mudallis ? (
              <span className={`pill warn ${styles['mudallisPill']}`}>
                مدلّس مستوى {n.tadlisLevel}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
