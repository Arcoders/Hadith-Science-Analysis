/**
 * Overview — the dashboard landing. Highlighted KPIs + grade distribution +
 * an advanced (sortable/filterable/searchable) recent-analyses table + quick
 * actions, with an empty state when there is no history yet.
 */
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, BarChart3, CheckCircle2, CalendarDays, Search, Sparkles } from 'lucide-react'
import { useAnalysisStore, type HistoryEntry } from '../../store/analysisStore'
import { classifyColor } from '../../shared/format'
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  SectionHeading,
  StatCard,
  type Column,
} from '../../shared/ui'
import styles from './OverviewPage.module.css'

const GRADE_RANK: Record<string, number> = {
  صحيح: 6,
  حسن: 5,
  'حسن لغيره': 4,
  ضعيف: 3,
  'ضعيف جداً': 2,
  موضوع: 1,
}

function relativeAr(ts: number, now: number): string {
  const diff = now - ts
  const day = 86_400_000
  if (diff < 60_000) return 'الآن'
  if (diff < 3_600_000) return `منذ ${Math.floor(diff / 60_000)} د`
  if (diff < day) return `منذ ${Math.floor(diff / 3_600_000)} س`
  if (diff < 2 * day) return 'أمس'
  return `منذ ${Math.floor(diff / day)} يوم`
}

export function OverviewPage() {
  const navigate = useNavigate()
  const history = useAnalysisStore((s) => s.history)
  const loadFromHistory = useAnalysisStore((s) => s.loadFromHistory)
  const fillGolden = useAnalysisStore((s) => s.fillGolden)
  const analyze = useAnalysisStore((s) => s.analyze)

  const [search, setSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useState('الكل')
  // Mount-time clock for relative dates / "this week" (stable across renders).
  const [now] = useState(() => Date.now())

  const stats = useMemo(() => {
    const total = history.length
    const avg = total ? Math.round(history.reduce((s, h) => s + h.score, 0) / total) : 0
    const sahih = history.filter((h) => h.classify === 'صحيح').length
    const sahihPct = total ? Math.round((sahih / total) * 100) : 0
    const weekAgo = now - 7 * 86_400_000
    const week = history.filter((h) => h.at >= weekAgo).length
    return { total, avg, sahihPct, week }
  }, [history, now])

  const distribution = useMemo(() => {
    const counts = new Map<string, number>()
    for (const h of history) counts.set(h.classify, (counts.get(h.classify) ?? 0) + 1)
    const max = Math.max(1, ...counts.values())
    return [...counts.entries()]
      .sort((a, b) => (GRADE_RANK[b[0]] ?? 0) - (GRADE_RANK[a[0]] ?? 0))
      .map(([grade, count]) => ({ grade, count, pct: Math.round((count / max) * 100) }))
  }, [history])

  const grades = useMemo(() => ['الكل', ...new Set(history.map((h) => h.classify))], [history])

  const filtered = useMemo(() => {
    const q = search.trim()
    return history.filter(
      (h) =>
        (gradeFilter === 'الكل' || h.classify === gradeFilter) &&
        (!q || h.isnad.includes(q) || h.matn.includes(q)),
    )
  }, [history, search, gradeFilter])

  const runGolden = () => {
    fillGolden()
    analyze()
    void navigate('/measure')
  }

  const open = (h: HistoryEntry) => {
    loadFromHistory(h.id)
    void navigate('/measure')
  }

  const columns: Column<HistoryEntry>[] = [
    {
      key: 'classify',
      header: 'الحكم',
      width: '110px',
      sortValue: (h) => GRADE_RANK[h.classify] ?? 0,
      render: (h) => <Badge tone={classifyColor(h.classify)}>{h.classify}</Badge>,
    },
    {
      key: 'isnad',
      header: 'الإسناد',
      render: (h) => <span className={styles['isnadCell']}>{h.isnad}</span>,
    },
    {
      key: 'score',
      header: 'الدرجة',
      width: '90px',
      align: 'center',
      sortValue: (h) => h.score,
      render: (h) => <span data-mono>{h.score}</span>,
    },
    {
      key: 'at',
      header: 'الوقت',
      width: '90px',
      align: 'center',
      sortValue: (h) => h.at,
      render: (h) => <span className="muted mini">{relativeAr(h.at, now)}</span>,
    },
  ]

  return (
    <div className={styles['page']}>
      <SectionHeading description="ملخّص نشاطك في تحليل الأسانيد وأحدث النتائج.">
        نظرة عامة
      </SectionHeading>

      {/* KPIs */}
      <div className={styles['stats']}>
        <StatCard label="إجمالي التحاليل" value={stats.total} icon={<Activity size={16} />} />
        <StatCard label="متوسط الدرجة" value={stats.avg} icon={<BarChart3 size={16} />} />
        <StatCard
          label="نسبة الصحيح"
          value={`${stats.sahihPct}%`}
          icon={<CheckCircle2 size={16} />}
          tone="accent"
        />
        <StatCard label="هذا الأسبوع" value={stats.week} icon={<CalendarDays size={16} />} />
      </div>

      {history.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Sparkles size={20} />}
            title="ابدأ أول تحليل"
            description="حلّل إسناداً يدوياً من اللوحة الجانبية، أو جرّب السلسلة الذهبية كنموذج."
            action={<Button onClick={runGolden}>حلّل نموذجاً</Button>}
          />
        </div>
      ) : (
        <>
          {/* Quick actions + grade distribution */}
          <div className={styles['twoCol']}>
            <div className="card">
              <SectionHeading level={3}>إجراءات سريعة</SectionHeading>
              <div className={styles['actions']}>
                <Button variant="ghost" onClick={runGolden} leftIcon={<Sparkles size={15} />}>
                  حلّل نموذجاً
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => void navigate('/quiz')}
                  leftIcon={<Activity size={15} />}
                >
                  ابدأ اختبار
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    document
                      .querySelector<HTMLInputElement>('input[aria-label="بحث في الرواة"]')
                      ?.focus()
                  }
                  leftIcon={<Search size={15} />}
                >
                  بحث راوٍ
                </Button>
              </div>
            </div>

            <div className="card">
              <SectionHeading level={3}>توزيع الأحكام</SectionHeading>
              <div className={styles['dist']}>
                {distribution.map((d) => (
                  <div key={d.grade} className={styles['distRow']}>
                    <span className={styles['distLabel']}>{d.grade}</span>
                    <div className={styles['distTrack']}>
                      <div
                        className={styles['distFill']}
                        data-tone={classifyColor(d.grade as never)}
                        style={{ width: `${d.pct}%` }}
                      />
                    </div>
                    <span className={styles['distCount']} data-mono>
                      {d.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Advanced recent table */}
          <div className="card">
            <SectionHeading
              level={3}
              action={
                <div className={styles['toolbar']}>
                  <div className={styles['searchBox']}>
                    <Search size={14} aria-hidden="true" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="ابحث في السجل…"
                      aria-label="ابحث في السجل"
                    />
                  </div>
                  <select
                    value={gradeFilter}
                    onChange={(e) => setGradeFilter(e.target.value)}
                    aria-label="تصفية حسب الحكم"
                    className={styles['filter']}
                  >
                    {grades.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              }
            >
              آخر التحاليل
            </SectionHeading>
            <DataTable columns={columns} rows={filtered} getRowId={(h) => h.id} onRowClick={open} />
          </div>
        </>
      )}
    </div>
  )
}
