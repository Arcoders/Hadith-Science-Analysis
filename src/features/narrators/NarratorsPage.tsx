/**
 * Tab الرواة — الخط الزمني + بطاقات الرواة del isnad actual, ambos clicables
 * para abrir el modal del راوي. Port estructural de index.html #tab-narrators
 * (reusa Timeline/NarratorCards de F8). El modal se gestiona vía uiStore.
 */
import { useAnalysisStore } from '../../store/analysisStore'
import { useUiStore } from '../../store/uiStore'
import { Timeline } from '../chain/Timeline'
import { NarratorCards } from '../chain/NarratorCards'

export function NarratorsPage() {
  const current = useAnalysisStore((s) => s.current)
  const openNarrator = useUiStore((s) => s.openNarrator)
  const links = current?.links ?? []

  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>📅 الخط الزمني</h2>
        <p className="mini muted">الشريط الكامل = الحياة. الداخلي = التدريس. الأخضر = تداخل.</p>
        <div style={{ marginTop: 10 }}>
          {current ? (
            <Timeline links={links} />
          ) : (
            <p className="muted" style={{ textAlign: 'center', padding: 30 }}>
              حلّل إسناداً أولاً
            </p>
          )}
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>
          👥 بطاقات الرواة <span className="mini muted">(انقر للتفاصيل)</span>
        </h2>
        <div style={{ marginTop: 10 }}>
          {current ? (
            <NarratorCards links={links} onNarratorClick={openNarrator} />
          ) : (
            <p className="muted" style={{ textAlign: 'center', padding: 20 }}>
              حلّل إسناداً أولاً — أو ابحث عن راوٍ في الشريط الجانبي
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
