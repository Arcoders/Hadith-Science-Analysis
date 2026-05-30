/**
 * Modal accesible — port de css/style.css .modal-overlay + showNarratorModal,
 * con mejoras de a11y exigidas por el plan (F16 adelantado aquí):
 *   - role="dialog" + aria-modal
 *   - focus trap (Tab/Shift+Tab ciclan dentro del modal)
 *   - Escape cierra
 *   - click en overlay cierra
 *   - restaura el foco al elemento previo al cerrar
 *   - autofocus en el botón de cierre
 */
import { useEffect, useRef, type ReactNode } from 'react'
import styles from './Modal.module.css'

interface ModalProps {
  open: boolean
  onClose: () => void
  labelledBy?: string
  children: ReactNode
}

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])'

export function Modal({ open, onClose, labelledBy, children }: ModalProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const prevFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    prevFocus.current = document.activeElement as HTMLElement | null
    // autofocus al botón de cierre tras montar
    closeBtnRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab') return
      const box = boxRef.current
      if (!box) return
      const items = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      )
      if (!items.length) return
      const first = items[0]!
      const last = items[items.length - 1]!
      const active = document.activeElement
      if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prevFocus.current?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className={styles['overlay']}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={boxRef}
        className={styles['box']}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
      >
        <button
          ref={closeBtnRef}
          type="button"
          className={styles['close']}
          onClick={onClose}
          aria-label="إغلاق"
        >
          ✕
        </button>
        {children}
      </div>
    </div>
  )
}
