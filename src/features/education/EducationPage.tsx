/**
 * Tab التعليم — المعايير الخمسة (accordion) + دراسات حالة + معجم المصطلحات.
 * Port estructural de index.html #tab-education + education.js (build*).
 * Las دراسات حالة cargan el isnad/matn y lo analizan (analyzeText) → /measure.
 */
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GLOSSARY } from '../../data/education/glossary'
import { CRITERIA_DETAIL, type CriterionDetail } from '../../data/education/criteria'
import { CASE_STUDIES, type CaseStudy } from '../../data/education/caseStudies'
import { useAnalysisStore } from '../../store/analysisStore'
import styles from './EducationPage.module.css'

export function EducationPage() {
  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>🎓 منهجية علم الحديث في خمسة معايير</h2>
        <p className="muted mini">
          يقوم هذا المختبر على المعايير الخمسة التي طبّقها علماء الحديث كالبخاري ومسلم وأحمد وابن
          معين لتمييز الصحيح من الضعيف. انقر على أي معيار للتفاصيل.
        </p>
        <div className="grid" style={{ gap: 8, marginTop: 10 }}>
          {CRITERIA_DETAIL.map((c) => (
            <CriterionCard key={c.id} c={c} />
          ))}
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>📚 دراسات حالة — أسانيد نموذجية</h2>
        <p className="muted mini">انقر لتحميل الإسناد في المختبر وتحليله.</p>
        <div className="grid g2" style={{ gap: 10, marginTop: 10 }}>
          {CASE_STUDIES.map((cs) => (
            <CaseStudyCard key={cs.title} cs={cs} />
          ))}
        </div>
      </div>

      <Glossary />
    </div>
  )
}

function CriterionCard({ c }: { c: CriterionDetail }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="card">
      <button
        type="button"
        className={styles['critHeader']}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <div>
          <span style={{ fontSize: 16 }}>{c.icon}</span> <strong>{c.arTitle}</strong>
        </div>
        <span className="mini muted">{open ? '▴' : '▾'}</span>
      </button>
      {open ? (
        <div className={styles['critBody']}>
          <blockquote className="note" style={{ margin: '8px 0' }}>
            &quot;{c.scholarRule}&quot;
          </blockquote>
          <p className="mini muted" style={{ margin: '6px 0' }}>
            <strong>طريقة الحساب:</strong> {c.howCalculated}
          </p>
          <div className={`card ${styles['formula']}`}>
            <code>{c.formula}</code>
          </div>
          <div className="grid g2" style={{ gap: 6, marginTop: 8 }}>
            {c.examples.map((ex, i) => (
              <div key={i} className={styles['exampleRow']}>
                <span className={`dot ${ex.c}`} />
                <span className="mini">{ex.e}</span>
                <span className={`pill ${ex.c} ${styles['examplePill']}`}>{ex.v}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function caseGradeTone(grade: string): 'ok' | 'warn' | 'bad' {
  if (grade.includes('صحيح')) return 'ok'
  if (grade.includes('حسن')) return 'warn'
  return 'bad'
}

function CaseStudyCard({ cs }: { cs: CaseStudy }) {
  const navigate = useNavigate()
  const analyzeText = useAnalysisStore((s) => s.analyzeText)
  const tone = caseGradeTone(cs.gradeExpected)

  const load = () => {
    analyzeText(cs.isnad, cs.matn)
    void navigate('/measure')
  }

  return (
    <div className="card">
      <div className={styles['caseHead']}>
        <strong>{cs.title}</strong>
        <span className={`pill ${tone}`}>{cs.gradeExpected}</span>
      </div>
      <div className={`mini muted ${styles['caseIsnad']}`}>{cs.isnad}</div>
      <div className={`mini ${styles['caseMatn']}`}>{cs.matn}</div>
      <p className="mini note">{cs.explanation}</p>
      <button className={`btn btn-sm ${styles['loadBtn']}`} onClick={load}>
        تحميل وتحليل ↗
      </button>
    </div>
  )
}

function Glossary() {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => {
    const q = query.trim()
    if (!q) return GLOSSARY
    const qLower = q.toLowerCase()
    return GLOSSARY.filter(
      (g) => g.term.includes(q) || g.def.includes(q) || g.en.toLowerCase().includes(qLower),
    )
  }, [query])

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>📖 معجم المصطلحات</h2>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="ابحث في المصطلحات…"
        aria-label="بحث في المصطلحات"
        style={{ marginBottom: 10 }}
      />
      <div className="grid g2" style={{ gap: 8 }}>
        {filtered.map((g) => (
          <div key={g.en} className="card" style={{ padding: 10 }}>
            <div className={styles['glossaryHead']}>
              <strong>{g.term}</strong>
              <span className={`mini muted ${styles['glossaryEn']}`}>{g.en}</span>
            </div>
            <p className="mini muted" style={{ margin: 0, lineHeight: 1.6 }}>
              {g.def}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
