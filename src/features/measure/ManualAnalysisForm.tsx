/**
 * Form de análisis manual del sidebar — isnad + matn + botones تحليل/ذهبي.
 * Port de los handlers de app.js:199-210. Al analizar navega a /measure.
 *
 * Inputs controlados desde el store (no react-hook-form: son 2 textareas sin
 * validación compleja; RHF se reserva para el form de generación con 9 campos).
 */
import { useNavigate } from 'react-router-dom'
import { useAnalysisStore } from '../../store/analysisStore'

export function ManualAnalysisForm() {
  const navigate = useNavigate()
  const isnad = useAnalysisStore((s) => s.isnad)
  const matn = useAnalysisStore((s) => s.matn)
  const setIsnad = useAnalysisStore((s) => s.setIsnad)
  const setMatn = useAnalysisStore((s) => s.setMatn)
  const analyze = useAnalysisStore((s) => s.analyze)
  const fillGolden = useAnalysisStore((s) => s.fillGolden)

  const onAnalyze = () => {
    const result = analyze()
    if (result) void navigate('/measure')
  }

  const disabled = !isnad.trim()

  return (
    <div className="grid" style={{ gap: 7 }}>
      <label className="mini">
        الإسناد
        <textarea
          value={isnad}
          onChange={(e) => setIsnad(e.target.value)}
          placeholder="حدثنا مالك عن نافع عن ابن عمر قال:"
          aria-label="نص الإسناد"
        />
      </label>
      <label className="mini">
        المتن (اختياري)
        <textarea
          value={matn}
          onChange={(e) => setMatn(e.target.value)}
          style={{ minHeight: 50 }}
          placeholder="المتن هنا…"
          aria-label="نص المتن"
        />
      </label>
      <div className="row" style={{ flexWrap: 'wrap', gap: 5 }}>
        <button className="btn" onClick={onAnalyze} disabled={disabled}>
          تحليل
        </button>
        <button className="ghost" onClick={fillGolden} title="املأ بالسلسلة الذهبية">
          ذهبي
        </button>
      </div>
    </div>
  )
}
