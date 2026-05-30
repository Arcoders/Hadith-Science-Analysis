/**
 * Listas de مؤشرات الإسناد / مؤشرات المتن. Port de ui.js:134 (listChecks).
 */
import type { AnalyzedLink } from '../../engine'

type Dot = 'ok' | 'warn' | 'bad' | 'info'

interface CheckItem {
  text: string
  tone: Dot
}

function isnadChecks(links: readonly AnalyzedLink[]): CheckItem[] {
  const items: CheckItem[] = []
  const badM = links.filter((l) => l.meetStatus === 'bad').length
  const warnM = links.filter((l) => l.meetStatus === 'warn').length
  items.push({
    text: `اتصال السند: ${badM ? `انقطاع في ${badM} وصلة` : warnM ? `تحفظ في ${warnM}` : 'جيد إجمالاً'}`,
    tone: badM ? 'bad' : warnM ? 'warn' : 'ok',
  })
  const tad = links.filter((l) => l.tadlisIssue === 'bad').length
  items.push({
    text: `التدليس: ${tad ? `${tad} موضع يحتاج تصريح سماع` : 'لا إشكال'}`,
    tone: tad ? 'warn' : 'ok',
  })
  const hid = links.filter((l) => l.hiddenCut?.hidden).length
  if (hid) items.push({ text: `انقطاع خفي محتمل في ${hid} وصلة`, tone: 'warn' })
  const ikh = links.filter((l) => l.ikht === 'warn').length
  if (ikh) items.push({ text: `اختلاط مؤثر في ${ikh} وصلة`, tone: 'warn' })
  if (links.length) {
    items.push({ text: `الصيغ: ${links.map((l) => l.verb).join(' • ')}`, tone: 'info' })
  }
  return items
}

function CheckUl({ items }: { items: CheckItem[] }) {
  return (
    <ul className="checks-list" style={{ padding: 0, listStyle: 'none' }}>
      {items.map((it, i) => (
        <li
          key={i}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 6,
            marginBottom: 5,
            fontSize: 12,
          }}
        >
          <span className={`dot ${it.tone}`} style={{ flexShrink: 0, marginTop: 3 }} />
          <span>{it.text}</span>
        </li>
      ))}
    </ul>
  )
}

interface ChecksListProps {
  links: readonly AnalyzedLink[]
  matn: string
  matnNotes: readonly string[]
}

export function IsnadChecks({ links }: { links: readonly AnalyzedLink[] }) {
  return <CheckUl items={isnadChecks(links)} />
}

export function MatnChecks({ matn, matnNotes }: Pick<ChecksListProps, 'matn' | 'matnNotes'>) {
  const items: CheckItem[] = !matn.trim()
    ? [{ text: 'لا متن — درجة افتراضية (80%)', tone: 'info' }]
    : matnNotes.map((n) => ({ text: n, tone: n.includes('سليم') ? 'ok' : 'warn' }))
  return <CheckUl items={items} />
}
