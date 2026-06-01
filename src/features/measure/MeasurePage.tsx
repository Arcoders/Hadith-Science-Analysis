/**
 * القياس tab — assembles gauge, KPI/histogram, weights breakdown, isnad/matn
 * view and the وصلات table. Structural port of index.html #tab-measure +
 * the analyzeOne/reloadResult logic of app.js.
 *
 * Reads everything from the analysisStore. The KPI/histogram operate on the
 * scores of the full history (the original's "batch").
 */
import { Printer } from 'lucide-react'
import { useAnalysisStore } from '../../store/analysisStore'
import { useUiStore } from '../../store/uiStore'
import { Button } from '../../shared/ui'
import { Gauge } from '../../shared/components/Gauge'
import { ClassifyBadge } from '../../shared/components/ClassifyBadge'
import { KpiStrip } from '../../shared/components/KpiStrip'
import { Histogram } from '../../shared/components/Histogram'
import { WeightsViz } from '../../shared/components/WeightsViz'
import { LinksTable } from '../../shared/components/LinksTable'
import { IsnadChecks, MatnChecks } from './ChecksList'
import styles from './MeasurePage.module.css'

export function MeasurePage() {
  const current = useAnalysisStore((s) => s.current)
  const history = useAnalysisStore((s) => s.history)
  const openNarrator = useUiStore((s) => s.openNarrator)
  const scores = history.map((h) => h.score)

  return (
    <div className="grid" style={{ gap: 12 }}>
      {/* KPI + Gauge */}
      <div className="card">
        <div className={styles['headerRow']}>
          <div className={styles['headerLeft']}>
            <h2 style={{ marginTop: 0 }}>لوحة القياس</h2>
            <div className="legend">
              <span className="row mini">
                <span className="dot ok" />
                صحيح ≥85
              </span>
              <span className="row mini">
                <span className="dot" style={{ background: 'var(--grade-hasan)' }} />
                حسن 70–84
              </span>
              <span className="row mini">
                <span className="dot warn" />
                لغيره 55–69
              </span>
              <span className="row mini">
                <span className="dot bad" />
                ضعيف &lt;55
              </span>
            </div>
            <div style={{ marginTop: 10 }}>
              {current ? (
                <ClassifyBadge classify={current.classify} />
              ) : (
                <span className="muted mini">لم يُحلَّل إسناد بعد</span>
              )}
            </div>
          </div>
          <Gauge value={current?.score ?? null} />
        </div>

        <div style={{ marginTop: 12 }}>
          <KpiStrip scores={scores} />
        </div>

        <div className="grid g3" style={{ marginTop: 12 }}>
          <div className="card">
            <div className={`mini muted ${styles['sectionLabel']}`}>توزيع الدرجات</div>
            <Histogram values={scores} />
          </div>
          <div className="card">
            <div className={`mini muted ${styles['sectionLabel']}`}>مؤشرات الإسناد</div>
            {current ? (
              <IsnadChecks links={current.links} />
            ) : (
              <span className="muted mini">—</span>
            )}
          </div>
          <div className="card">
            <div className={`mini muted ${styles['sectionLabel']}`}>مؤشرات المتن</div>
            {current ? (
              <MatnChecks matn={current.matn} matnNotes={current.breakdown.matnNotes} />
            ) : (
              <span className="muted mini">—</span>
            )}
          </div>
        </div>

        {current ? (
          <div className="card" style={{ marginTop: 10 }}>
            <div className={`mini muted ${styles['sectionLabel']}`}>المعايير الخمسة</div>
            <WeightsViz breakdown={current.breakdown} />
          </div>
        ) : null}
      </div>

      {/* Caso analizado */}
      {current ? (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
            <h2 style={{ margin: 0 }}>الحالة المحلَّلة</h2>
            <Button
              variant="ghost"
              size="sm"
              className="no-print"
              leftIcon={<Printer size={14} aria-hidden="true" />}
              onClick={() => window.print()}
            >
              طبع التخريج
            </Button>
          </div>
          <div className="grid g2" style={{ marginBottom: 10 }}>
            <div>
              <div className="mini muted">الإسناد</div>
              <div className={styles['isnadView']}>{current.isnad}</div>
            </div>
            <div>
              <div className="mini muted">المتن</div>
              <div className={styles['isnadView']}>{current.matn || '—'}</div>
            </div>
          </div>
          <LinksTable links={current.links} onNarratorClick={openNarrator} />
        </div>
      ) : (
        <div className="card">
          <p className="muted" style={{ textAlign: 'center', padding: 24 }}>
            أدخل إسناداً في الشريط الجانبي واضغط «تحليل» — أو «ذهبي» للسلسلة الذهبية.
          </p>
        </div>
      )}
    </div>
  )
}
