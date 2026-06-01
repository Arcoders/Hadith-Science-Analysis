import type { ReactNode } from 'react'

type PillTone = 'ok' | 'warn' | 'bad' | 'info' | 'neutral'

interface PillProps {
  tone?: PillTone
  children: ReactNode
  title?: string
  className?: string
}

/** Pill / badge primitive — uses the global `.pill.{tone}` classes. */
export function Pill({ tone = 'neutral', children, title, className }: PillProps) {
  const toneClass = tone === 'neutral' ? '' : tone
  const cls = ['pill', toneClass, className].filter(Boolean).join(' ')
  return (
    <span className={cls} title={title}>
      {children}
    </span>
  )
}
