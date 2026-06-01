/**
 * Topbar — brand, a search/command trigger (⌘K), theme toggle and the primary
 * «+ تحليل جديد» action. The hamburger (mobile) toggles the nav drawer.
 */
import { Menu, Plus, Search } from 'lucide-react'
import { ThemeToggle } from '../shared/ui'
import styles from './Topbar.module.css'

interface TopbarProps {
  onMenuClick: () => void
  onSearchClick: () => void
  onNewAnalysis: () => void
}

export function Topbar({ onMenuClick, onSearchClick, onNewAnalysis }: TopbarProps) {
  return (
    <header className={styles['topbar']}>
      <button
        type="button"
        className={styles['menuBtn']}
        onClick={onMenuClick}
        aria-label="فتح قائمة التنقل"
      >
        <Menu size={20} aria-hidden="true" />
      </button>

      <span className={styles['brand']}>مختبر الحديث</span>

      <button
        type="button"
        className={styles['search']}
        onClick={onSearchClick}
        aria-label="بحث وأوامر"
      >
        <Search size={15} aria-hidden="true" />
        <span className={styles['searchText']}>بحث وأوامر…</span>
        <kbd className={styles['kbd']}>⌘K</kbd>
      </button>

      <div className={styles['actions']}>
        <ThemeToggle />
        <button
          type="button"
          className={`btn ${styles['newBtn']}`}
          onClick={onNewAnalysis}
          title="تحليل جديد"
        >
          <Plus size={15} aria-hidden="true" />
          <span>جديد</span>
        </button>
      </div>
    </header>
  )
}
