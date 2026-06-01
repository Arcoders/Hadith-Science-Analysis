/** StatCard — a highlighted metric: value (mono), label, optional sub + icon. */
import type { ReactNode } from 'react'
import styles from './StatCard.module.css'

interface StatCardProps {
  label: string
  value: ReactNode
  sub?: ReactNode
  icon?: ReactNode
  tone?: 'default' | 'accent'
}

export function StatCard({ label, value, sub, icon, tone = 'default' }: StatCardProps) {
  return (
    <div className={`${styles['card']} ${tone === 'accent' ? styles['accent'] : ''}`}>
      <div className={styles['head']}>
        <span className={styles['label']}>{label}</span>
        {icon ? (
          <span className={styles['icon']} aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </div>
      <div className={styles['value']}>{value}</div>
      {sub ? <div className={styles['sub']}>{sub}</div> : null}
    </div>
  )
}
