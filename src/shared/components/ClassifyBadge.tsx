/** Badge de clasificación (صحيح/حسن/…) — port de ui.js:269. */
import type { HadithGrade } from '../../engine'
import { classifyColor } from '../format'

export function ClassifyBadge({ classify }: { classify: HadithGrade }) {
  const tone = classifyColor(classify)
  return (
    <span className={`pill ${tone}`} style={{ fontSize: 14, padding: '6px 16px', fontWeight: 900 }}>
      {classify}
    </span>
  )
}
