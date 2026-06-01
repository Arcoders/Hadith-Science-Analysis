/**
 * Primary navigation — slim labelled rail (icons + Arabic labels). NavLink sets
 * `aria-current="page"` on the active route automatically. On ≤1024px it becomes
 * a drawer (toggled from the Topbar) with a backdrop. Labels are the accessible
 * names (icons decorative).
 */
import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from './navItems'
import styles from './AppNav.module.css'

interface AppNavProps {
  open: boolean
  onNavigate: () => void
}

export function AppNav({ open, onNavigate }: AppNavProps) {
  return (
    <>
      {open ? <div className={styles['backdrop']} onClick={onNavigate} aria-hidden="true" /> : null}
      <nav className={`${styles['nav']} ${open ? styles['open'] : ''}`} aria-label="التنقل الرئيسي">
        <ul className={styles['list']}>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  isActive ? `${styles['item']} ${styles['active']}` : styles['item']
                }
              >
                <Icon size={18} aria-hidden="true" className={styles['icon']} />
                <span className={styles['label']}>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}
