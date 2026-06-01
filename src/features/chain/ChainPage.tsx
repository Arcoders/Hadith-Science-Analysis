/**
 * السند المرئي tab — assembles the 4 SVG visualizations + بطاقات الرواة +
 * مفتاح الألوان. Structural port of index.html #tab-chain. Reads the current
 * analysis from the store.
 */
import { useAnalysisStore } from '../../store/analysisStore'
import { useUiStore } from '../../store/uiStore'
import { IsnadChain } from './IsnadChain'
import { Radar } from './Radar'
import { Timeline } from './Timeline'
import { GeoRoute } from './GeoRoute'
import { NarratorCards } from './NarratorCards'
import { MultiChainPanel } from './MultiChainPanel'

function EmptyHint() {
  return (
    <p className="muted" style={{ textAlign: 'center', padding: 40 }}>
      حلّل إسناداً أولاً
    </p>
  )
}

export function ChainPage() {
  const current = useAnalysisStore((s) => s.current)
  const openNarrator = useUiStore((s) => s.openNarrator)
  const links = current?.links ?? []

  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="grid g2" style={{ gap: 12 }}>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>
            مخطط السند <span className="mini muted">(انقر للتفاصيل)</span>
          </h2>
          <div style={{ minHeight: 220 }}>
            {current ? <IsnadChain links={links} onNarratorClick={openNarrator} /> : <EmptyHint />}
          </div>
        </div>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>مخطط المعايير الخمسة</h2>
          <div style={{ minHeight: 220 }}>
            {current ? <Radar breakdown={current.breakdown} /> : <EmptyHint />}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>الخط الزمني للرواة</h2>
        {current ? <Timeline links={links} /> : <EmptyHint />}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>المسار الجغرافي</h2>
        {current ? <GeoRoute links={links} /> : <EmptyHint />}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>بطاقات الرواة</h2>
        {current ? <NarratorCards links={links} onNarratorClick={openNarrator} /> : <EmptyHint />}
      </div>

      <MultiChainPanel />

      <ColorKey />
    </div>
  )
}

function KeyRow({ color, label }: { color: string; label: string }) {
  return (
    <div className="row" style={{ gap: 6 }}>
      <span style={{ width: 12, height: 12, background: color, borderRadius: 3, flexShrink: 0 }} />
      {label}
    </div>
  )
}

function ColorKey() {
  return (
    <div className="card">
      <div className="mini muted" style={{ marginBottom: 8 }}>
        مفتاح الألوان
      </div>
      <div className="grid g2" style={{ gap: 6, fontSize: 12, color: 'var(--muted)' }}>
        <KeyRow color="var(--grade-sahih)" label="ثقة حافظ ≥90%" />
        <KeyRow color="var(--grade-hasan)" label="ثقة 75–89%" />
        <KeyRow color="var(--grade-daif)" label="صدوق 60–74%" />
        <KeyRow color="var(--grade-mawdu)" label="ضعيف <40%" />
        <KeyRow color="var(--grade-sahih)" label="سهم = حدثنا (سماع)" />
        <KeyRow color="var(--grade-daif)" label="سهم = عن ثقة" />
        <KeyRow color="var(--grade-mawdu)" label="سهم متقطع = مدلّس+عن" />
        <KeyRow color="var(--accent-2)" label="سهم = أخبرنا" />
      </div>
    </div>
  )
}
