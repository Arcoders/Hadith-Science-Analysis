/**
 * ThemeToggle — switches between نهار (light) and ليل (dark). Accessible
 * (`aria-pressed`), persists via settingsStore, and applies the theme to
 * `<html data-theme>` immediately.
 */
import { Moon, Sun } from 'lucide-react'
import { useSettingsStore } from '../../store/settingsStore'
import styles from './ThemeToggle.module.css'

export function ThemeToggle() {
  const theme = useSettingsStore((s) => s.theme)
  const toggle = useSettingsStore((s) => s.toggleTheme)
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      className={styles['toggle']}
      onClick={toggle}
      aria-pressed={isDark}
      aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
    >
      {isDark ? <Sun size={15} aria-hidden /> : <Moon size={15} aria-hidden />}
      <span>{isDark ? 'نهار' : 'ليل'}</span>
    </button>
  )
}
