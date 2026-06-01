/**
 * Sidebar "📡 أحاديث حقيقية" section. Port of the app.js handlers
 * (fetchHadith/fetchRandom) + index.html. Uses TanStack Query (useHadithQuery).
 * On receiving a hadith → analyzes it (analyzeText) and navigates to /measure.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listCollections, COLLECTION_META } from '../../shared/api/hadithApi'
import { useHadithQuery } from '../../shared/api/useHadith'
import { useAnalysisStore } from '../../store/analysisStore'
import styles from './ApiPanel.module.css'

const COLLECTIONS = listCollections()

export function ApiPanel() {
  const navigate = useNavigate()
  const analyzeText = useAnalysisStore((s) => s.analyzeText)

  const [collection, setCollection] = useState('bukhari')
  const [numberInput, setNumberInput] = useState(1)
  const [activeNumber, setActiveNumber] = useState<number | null>(null)
  const [enabled, setEnabled] = useState(false)
  const appliedId = useRef<string | null>(null)

  const query = useHadithQuery(collection, activeNumber, enabled)

  // On new data arriving → analyze + navigate (once per hadith).
  useEffect(() => {
    const data = query.data
    if (!data || appliedId.current === data.id) return
    appliedId.current = data.id
    const isnadForAnalysis = data.isnad || data.fullArab
    if (isnadForAnalysis) {
      analyzeText(isnadForAnalysis, data.matn)
      void navigate('/measure')
    }
  }, [query.data, analyzeText, navigate])

  const doFetch = () => {
    appliedId.current = null
    setActiveNumber(numberInput)
    setEnabled(true)
    // if the number didn't change, force a refetch (cache allows it, but we want to re-apply)
    if (activeNumber === numberInput) void query.refetch()
  }

  const doRandom = () => {
    const meta = COLLECTION_META[collection] ?? COLLECTION_META['bukhari']!
    const n = Math.floor(Math.random() * meta.total) + 1
    appliedId.current = null
    setNumberInput(n)
    setActiveNumber(n)
    setEnabled(true)
  }

  const statusClass = query.isFetching
    ? styles['loading']
    : query.isError
      ? styles['bad']
      : query.isSuccess
        ? styles['ok']
        : ''
  const statusText = query.isFetching
    ? 'جارٍ التحميل…'
    : query.isError
      ? `فشل: ${query.error.message}`
      : query.isSuccess
        ? `تم: ${query.data.source} #${query.data.number}`
        : 'جاهز'

  return (
    <div className="grid" style={{ gap: 7 }}>
      <div className={`${styles['status']} ${statusClass}`} role="status">
        {query.isFetching ? <span className="spinner" /> : null}
        {statusText}
      </div>
      <div className="grid g2">
        <label className="mini">
          المجموعة
          <select
            value={collection}
            onChange={(e) => setCollection(e.target.value)}
            aria-label="المجموعة"
          >
            {COLLECTIONS.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.ar}
              </option>
            ))}
          </select>
        </label>
        <label className="mini">
          الرقم
          <input
            type="number"
            min={1}
            value={numberInput}
            onChange={(e) => setNumberInput(Number(e.target.value))}
            aria-label="رقم الحديث"
          />
        </label>
      </div>
      <div className="row">
        <button className="btn" onClick={doFetch}>
          تحميل
        </button>
        <button className="ghost" onClick={doRandom}>
          عشوائي
        </button>
      </div>
    </div>
  )
}
