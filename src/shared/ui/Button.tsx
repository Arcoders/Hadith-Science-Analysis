/**
 * Button — thin wrapper over the global button styles (.btn/.ghost/.danger),
 * keeping a single source of truth in globals.css while adding icon layout and
 * a typed `variant`/`size` API for new code. Legacy `className="btn"` usages
 * keep working unchanged.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './Button.module.css'

type Variant = 'primary' | 'ghost' | 'danger'

const VARIANT_CLASS: Record<Variant, string> = {
  primary: 'btn',
  ghost: 'ghost',
  danger: 'danger',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'sm' | 'md'
  leftIcon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const cls = [
    styles['btn'],
    VARIANT_CLASS[variant],
    size === 'sm' ? 'btn-sm' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button type={type} className={cls} {...rest}>
      {leftIcon ? (
        <span className={styles['icon']} aria-hidden="true">
          {leftIcon}
        </span>
      ) : null}
      {children}
    </button>
  )
}
