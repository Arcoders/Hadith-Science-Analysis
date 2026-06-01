/**
 * SectionHeading — a clean SaaS section header: a bold title, an optional
 * muted description, and an optional right-aligned action slot. No ornament,
 * no glyph (neutral, content-first).
 */
import type { ReactNode } from 'react'
import styles from './SectionHeading.module.css'

interface SectionHeadingProps {
  children: ReactNode
  description?: ReactNode
  action?: ReactNode
  level?: 2 | 3
  className?: string
  id?: string
}

export function SectionHeading({
  children,
  description,
  action,
  level = 2,
  className,
  id,
}: SectionHeadingProps) {
  const Tag = level === 3 ? 'h3' : 'h2'
  return (
    <div className={`${styles['wrap']} ${className ?? ''}`}>
      <div className={styles['row']}>
        <Tag id={id} className={styles['title']}>
          {children}
        </Tag>
        {action ? <div className={styles['action']}>{action}</div> : null}
      </div>
      {description ? <p className={styles['desc']}>{description}</p> : null}
    </div>
  )
}
