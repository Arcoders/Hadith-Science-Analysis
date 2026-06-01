/**
 * App shell (SaaS): Topbar + slim AppNav + routed main + contextual InputRail
 * + CommandPalette. On ≤1024px the nav and rail become drawers.
 *
 * The input rail (analysis tools) shows only on Overview and /measure; the
 * 6 feature routes render in <main>. ⌘K/Ctrl+K opens the command palette.
 */
import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Topbar } from './Topbar'
import { AppNav } from './AppNav'
import { InputRail } from './InputRail'
import { CommandPalette } from './CommandPalette'
import { RAIL_ROUTES } from './navItems'
import { NarratorModal } from '../features/narrators/NarratorModal'
import styles from './Layout.module.css'

export function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [navOpen, setNavOpen] = useState(false)
  const [railOpen, setRailOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  const showRail = RAIL_ROUTES.has(location.pathname)
  const showHistory = location.pathname === '/measure'

  // ⌘K / Ctrl+K toggles the command palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Close transient drawers when the route changes (standard overlay sync).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close overlays on navigation
    setNavOpen(false)
    setRailOpen(false)
  }, [location.pathname])

  const onNewAnalysis = () => {
    if (!showRail) {
      void navigate('/measure')
      return
    }
    setRailOpen(true)
    requestAnimationFrame(() => {
      document.querySelector<HTMLTextAreaElement>('textarea[aria-label="نص الإسناد"]')?.focus()
    })
  }

  return (
    <div className={styles['app']} data-rail={showRail ? 'true' : 'false'}>
      <a href="#main-content" className="skip-link">
        تخطَّ إلى المحتوى
      </a>

      <Topbar
        onMenuClick={() => setNavOpen(true)}
        onSearchClick={() => setPaletteOpen(true)}
        onNewAnalysis={onNewAnalysis}
      />

      <div className={styles['body']}>
        <AppNav open={navOpen} onNavigate={() => setNavOpen(false)} />

        <main
          id="main-content"
          tabIndex={-1}
          className={styles['main']}
          aria-label="المحتوى الرئيسي"
        >
          <Suspense
            fallback={
              <p className="muted" style={{ textAlign: 'center', padding: 40 }}>
                <span className="spinner" /> جارٍ التحميل…
              </p>
            }
          >
            <Outlet />
          </Suspense>
        </main>

        {showRail ? (
          <InputRail showHistory={showHistory} open={railOpen} onClose={() => setRailOpen(false)} />
        ) : null}
      </div>

      {paletteOpen ? <CommandPalette onClose={() => setPaletteOpen(false)} /> : null}
      <NarratorModal />
    </div>
  )
}
