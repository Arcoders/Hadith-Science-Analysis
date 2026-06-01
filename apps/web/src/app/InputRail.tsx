/**
 * InputRail — the analysis tools, separated from navigation. Shown on Overview
 * and /measure (contextual). On ≤1024px it becomes a drawer. Lives in the app
 * shell (composes feature panels). `showHistory` adds the «السجل الأخير» section
 * (on /measure).
 */
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { ManualAnalysisForm } from '../features/measure/ManualAnalysisForm'
import { WeightsSliders } from '../features/measure/WeightsSliders'
import { HistoryPanel } from '../features/measure/HistoryPanel'
import { NarratorSearch } from '../features/narrators/NarratorSearch'
import { ApiPanel } from '../features/api/ApiPanel'
import styles from './InputRail.module.css'

function RailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles['section']}>
      <h2 className={styles['heading']}>{title}</h2>
      {children}
    </section>
  )
}

interface InputRailProps {
  showHistory?: boolean
  open: boolean
  onClose: () => void
}

export function InputRail({ showHistory = false, open, onClose }: InputRailProps) {
  return (
    <>
      {open ? <div className={styles['backdrop']} onClick={onClose} aria-hidden="true" /> : null}
      <aside
        className={`${styles['rail']} ${open ? styles['open'] : ''}`}
        aria-label="أدوات التحليل"
      >
        <div className={styles['mobileHeader']}>
          <span>أدوات التحليل</span>
          <button type="button" onClick={onClose} aria-label="إغلاق" className={styles['closeBtn']}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <RailSection title="تحليل يدوي">
          <ManualAnalysisForm />
        </RailSection>
        <RailSection title="أحاديث حقيقية">
          <ApiPanel />
        </RailSection>
        <RailSection title="بحث الرواة">
          <NarratorSearch />
        </RailSection>
        <RailSection title="أوزان التقييم">
          <WeightsSliders />
        </RailSection>
        {showHistory ? (
          <RailSection title="السجل الأخير">
            <HistoryPanel />
          </RailSection>
        ) : null}
      </aside>
    </>
  )
}
