/**
 * العلل tab — panel of علل المرصودة (from the current analysis) + دليل العلل.
 * Structural port of index.html #tab-illal.
 */
import { useAnalysisStore } from '../../store/analysisStore'
import { SectionHeading } from '../../shared/ui'
import { IllalPanel } from './IllalPanel'

function GuideItem({ tone, title, desc }: { tone: string; title: string; desc: string }) {
  return (
    <div className="card" style={{ padding: 10 }}>
      <strong className={tone}>{title}</strong>
      <br />
      <span className="muted">{desc}</span>
    </div>
  )
}

export function IllalPage() {
  const current = useAnalysisStore((s) => s.current)

  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="card">
        <SectionHeading>العلل المرصودة</SectionHeading>
        <p className="mini muted" style={{ marginBottom: 12 }}>
          <span className="pill bad" style={{ fontSize: 11 }}>
            قادح
          </span>{' '}
          <span className="pill warn" style={{ fontSize: 11 }}>
            مؤثر
          </span>{' '}
          <span className="pill info" style={{ fontSize: 11 }}>
            محتمل
          </span>
        </p>
        {current ? (
          <IllalPanel illal={current.illal} />
        ) : (
          <p className="muted" style={{ textAlign: 'center', padding: 30 }}>
            حلّل إسناداً أولاً
          </p>
        )}
      </div>

      <div className="card">
        <SectionHeading>دليل العلل</SectionHeading>
        <div className="grid g2" style={{ gap: 8, fontSize: 12 }}>
          <GuideItem tone="bad" title="الانقطاع" desc="احتمالية لقاء أقل من 40%" />
          <GuideItem tone="warn" title="التدليس" desc="مدلّس + «عن» بلا سماع" />
          <GuideItem tone="warn" title="انقطاع خفي" desc="فجوة طبقات > 2" />
          <GuideItem tone="warn" title="اختلاط" desc="سماع بعد الاختلاط" />
          <GuideItem tone="bad" title="ضعف شديد" desc="درجة الراوي < 30%" />
          <GuideItem tone="bad" title="جهالة" desc="غير موثّق في الرجال" />
          <GuideItem tone="warn" title="القلب" desc="انقلاب ترتيب الشيخ والتلميذ" />
          <GuideItem tone="warn" title="مخالفة الثقات" desc="راوٍ ليّن بين الثقات" />
          <GuideItem tone="info" title="التصحيف" desc="اسم يلتبس بآخر بالإعجام" />
          <GuideItem tone="info" title="الإدراج" desc="عبارة مُقحَمة في المتن" />
        </div>
      </div>
    </div>
  )
}
