/**
 * Accessible modal — port of css/style.css .modal-overlay + showNarratorModal,
 * with the a11y improvements required by the plan (F16 brought forward here):
 *   - role="dialog" + aria-modal
 *   - focus trap (Tab/Shift+Tab cycle within the modal)
 *   - Escape closes
 *   - click on overlay closes
 *   - restores focus to the previously-focused element on close
 *   - autofocus on the close button
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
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
    // autofocus the close button after mounting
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
          <X size={16} aria-hidden="true" />
        </button>
        {children}
      </div>
    </div>
  )
}
