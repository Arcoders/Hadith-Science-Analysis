/** الحُكم — the verdict stamp (صحيح/حسن/…). Naskh, grade-colored. */
import type { HadithGrade } from '../../engine'
import { classifyColor } from '../format'
import styles from './ClassifyBadge.module.css'

export function ClassifyBadge({ classify }: { classify: HadithGrade }) {
  const tone = classifyColor(classify)
  return <span className={`${styles['badge']} ${styles[tone]}`}>{classify}</span>
}
