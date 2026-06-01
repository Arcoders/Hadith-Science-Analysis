/** Generic status badge — subtle tinted pill with a semantic tone. */
import type { ReactNode } from 'react'
import styles from './Badge.module.css'

type Tone = 'neutral' | 'ok' | 'warn' | 'bad' | 'info'

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`${styles['badge']} ${styles[tone]}`}>{children}</span>
}
