/**
 * الرواة tab — الخط الزمني + بطاقات الرواة of the current isnad, both clickable
 * to open the راوي modal. Structural port of index.html #tab-narrators
 * (reuses Timeline/NarratorCards from F8). The modal is managed via uiStore.
 */
import { useAnalysisStore } from '../../store/analysisStore'
import { useUiStore } from '../../store/uiStore'
import { SectionHeading } from '../../shared/ui'
import { Timeline } from '../chain/Timeline'
import { NarratorCards } from '../chain/NarratorCards'

export function NarratorsPage() {
  const current = useAnalysisStore((s) => s.current)
  const openNarrator = useUiStore((s) => s.openNarrator)
  const links = current?.links ?? []

  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="card">
        <SectionHeading>الخط الزمني</SectionHeading>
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
        <SectionHeading>
          بطاقات الرواة <span className="mini muted">(انقر للتفاصيل)</span>
        </SectionHeading>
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
