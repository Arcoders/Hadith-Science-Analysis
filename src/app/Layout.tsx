/**
 * Shell de la app: sidebar (placeholder hasta F7) + main panel con TabNav + Outlet.
 *
 * Las 6 rutas se montan como children del Outlet. NavLink resuelve el activo
 * automáticamente — el `tabBtnActive` se aplica en `className={({isActive})}`.
 *
 * Notación bracket en styles[...] viene de strict TS `noPropertyAccessFromIndexSignature`.
 */
import { NavLink, Outlet } from 'react-router-dom'
import styles from './Layout.module.css'
import { ManualAnalysisForm } from '../features/measure/ManualAnalysisForm'
import { WeightsSliders } from '../features/measure/WeightsSliders'
import { HistoryPanel } from '../features/measure/HistoryPanel'
import { NarratorSearch } from '../features/narrators/NarratorSearch'
import { NarratorModal } from '../features/narrators/NarratorModal'
import { ApiPanel } from '../features/api/ApiPanel'

interface TabDef {
  to: string
  label: string
  icon: string
}

const TABS: readonly TabDef[] = [
  { to: '/measure', label: 'القياس', icon: '📊' },
  { to: '/chain', label: 'السند', icon: '🔗' },
  { to: '/narrators', label: 'الرواة', icon: '👥' },
  { to: '/illal', label: 'العلل', icon: '⚕️' },
  { to: '/quiz', label: 'الاختبار', icon: '🎓' },
  { to: '/education', label: 'التعليم', icon: '📖' },
]

export function Layout() {
  return (
    <div className={styles['layout']}>
      <a href="#main-content" className="skip-link">
        تخطَّ إلى المحتوى
      </a>
      <aside className={styles['sidebar']} aria-label="الشريط الجانبي">
        <h1 className={styles['sidebarTitle']}>
          🔬 مختبر
          <br />
          علم الحديث
        </h1>
        <p className={styles['sidebarSubtitle']}>تحليل الأسانيد بمعايير المحدّثين الكلاسيكيين</p>

        <h2>📡 أحاديث حقيقية</h2>
        <ApiPanel />

        <h2>✏️ تحليل يدوي</h2>
        <ManualAnalysisForm />

        <h2>🔍 بحث الرواة</h2>
        <NarratorSearch />

        <h2>⚖️ أوزان التقييم</h2>
        <WeightsSliders />

        <h2>📋 السجل الأخير</h2>
        <HistoryPanel />
      </aside>

      <main id="main-content" tabIndex={-1} className={styles['main']} aria-label="المحتوى الرئيسي">
        <nav className={styles['tabNav']} aria-label="تبويبات">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) =>
                isActive ? `${styles['tabBtn']} ${styles['tabBtnActive']}` : styles['tabBtn']
              }
            >
              {t.icon} {t.label}
            </NavLink>
          ))}
        </nav>
        <Outlet />
      </main>

      <NarratorModal />
    </div>
  )
}
