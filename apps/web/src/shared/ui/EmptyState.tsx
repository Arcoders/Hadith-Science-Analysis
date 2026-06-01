/** EmptyState — icon + title + description + optional CTA, centered in a card. */
import type { ReactNode } from 'react'
import styles from './EmptyState.module.css'

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className={styles['empty']}>
      {icon ? (
        <div className={styles['icon']} aria-hidden="true">
          {icon}
        </div>
      ) : null}
      <p className={styles['title']}>{title}</p>
      {description ? <p className={styles['desc']}>{description}</p> : null}
      {action ? <div className={styles['action']}>{action}</div> : null}
    </div>
  )
}
