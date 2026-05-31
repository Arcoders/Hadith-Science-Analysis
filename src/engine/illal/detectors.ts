/**
 * Advanced علل detectors (F12) — the 4 that do NOT require a multi-طريق corpus:
 *   1. قلب          — انقلاب ترتيب شيخ/تلميذ (known relationship inverted)
 *   2. تصحيف        — اسم يلتبس بآخر بسبب اختلاف الإعجام (نفس الرسم)
 *   3. إدراج        — عبارة مُقحَمة في المتن (heuristic)
 *   4. مخالفة الثقات — راوٍ ضعيف بين ثقات (partial proxy حتى توفّر الطرق في F14)
 *
 * Pure: they do not mutate state. They operate on the already-resolved
 * AnalyzedLink + the DB. They do NOT enter `detectIllal` (frozen for parity) —
 * exposed via `Engine.detectIllalExtended`.
 */
import type { AnalyzedLink, Illah, NarratorRecord } from '../types'
import { normName } from '../matching/normalize'
import { rasmSkeleton } from './rasm'

/** Derives the ordered isnad nodes: [student[0], ...teachers]. */
function nodesOf(links: readonly AnalyzedLink[]): NarratorRecord[] {
  if (!links.length) return []
  return [links[0]!.student, ...links.map((l) => l.teacher)]
}

/** Does `name` (normalized) appear in the relations list? (equality or inclusion). */
function nameInList(name: string, list: readonly string[] | undefined): boolean {
  if (!list?.length || !name) return false
  const target = normName(name)
  if (!target) return false
  for (const entry of list) {
    const e = normName(entry)
    if (!e) continue
    if (e === target || e.includes(target) || target.includes(e)) return true
  }
  return false
}

// ─── 1. قلب — انقلاب الشيخ والتلميذ ────────────────────────────────────────
export function detectQalb(links: readonly AnalyzedLink[]): Illah[] {
  const out: Illah[] = []
  for (const link of links) {
    const { student, teacher } = link
    if (student.__unknown || teacher.__unknown) continue
    // Known correct direction: the طالب روى عن الشيخ.
    const forwardKnown =
      nameInList(teacher.name, student.teachers) || nameInList(student.name, teacher.students)
    // Known reverse direction: the "شيخ" هو في الحقيقة تلميذ الطالب.
    const reverseKnown =
      nameInList(teacher.name, student.students) || nameInList(student.name, teacher.teachers)
    if (reverseKnown && !forwardKnown) {
      out.push({
        type: 'قلب',
        severity: 'مؤثر',
        sev: 2,
        icon: '🔄',
        who: `${student.name} ← ${teacher.name}`,
        desc: `العلاقة المعروفة معكوسة: «${teacher.name}» معدود في تلاميذ «${student.name}» لا في مشايخه — قد يكون السند مقلوباً.`,
        remedy: 'راجع ترتيب الراويين؛ قد يكون وقع قلبٌ بين الشيخ والتلميذ في النسخة.',
      })
    }
  }
  return out
}

// ─── 2. تصحيف — التباس بالإعجام ─────────────────────────────────────────────
export function detectTashif(
  links: readonly AnalyzedLink[],
  db: readonly NarratorRecord[],
): Illah[] {
  const out: Illah[] = []
  const seen = new Set<string>()
  for (const n of nodesOf(links)) {
    if (n.__unknown) continue
    const nm = normName(n.name)
    if (!nm || nm.length < 4 || seen.has(nm)) continue
    seen.add(nm)
    const skel = rasmSkeleton(n.name)
    if (skel.length < 4) continue
    // Look for another راوٍ with the same rasm but a different اسم.
    let confus: NarratorRecord | undefined
    for (const other of db) {
      if (other === n || other.__unknown) continue
      const onm = normName(other.name)
      if (onm === nm) continue
      if (rasmSkeleton(other.name) === skel) {
        confus = other
        break
      }
    }
    if (confus) {
      out.push({
        type: 'تصحيف محتمل',
        severity: 'محتمل',
        sev: 1,
        icon: '✒️',
        who: n.name,
        desc: `«${n.name}» يشترك في الرسم مع «${confus.name}» (يختلفان بالإعجام فقط) — احتمال تصحيف عند النسخ.`,
        remedy: 'تحقّق من ضبط الاسم في النسخ الخطية ومن طبقة الراوي لتمييزه عن مُشابهه.',
      })
    }
  }
  return out
}

// ─── 3. إدراج — عبارة مُقحَمة في المتن (heuristic) ──────────────────────────
// Note: \b does NOT work with Arabic (it's for Latin word chars). We use
// explicit boundaries by space/علامة (^|[\s،.]) + lookahead.
const IDRAJ_MARKERS: readonly RegExp[] = [
  /(?:^|[\s،.])يعني(?=[\s،.]|$)/,
  /(?:^|[\s،.])أي\s*[:،]/,
  /(?:^|[\s،.])قال\s+(?:أبو|ابن|الإمام|الزهري|الراوي)/,
]

export function detectIdraj(matn: string | null | undefined): Illah[] {
  if (!matn) return []
  const text = matn.trim()
  if (text.length < 20) return []
  for (const re of IDRAJ_MARKERS) {
    const m = re.exec(text)
    // Only counts if the marker is IN THE MIDDLE of the متن (not at the start).
    if (m && m.index > 12) {
      return [
        {
          type: 'إدراج محتمل',
          severity: 'محتمل',
          sev: 1,
          icon: '➕',
          who: 'المتن',
          desc: `عبارة تفسيرية مُقحَمة محتملة في المتن («${m[0]}») — قد تكون مُدرَجة من كلام أحد الرواة لا من الحديث.`,
          remedy: 'قارن المتن برواياته الأخرى لتمييز المُدرَج من أصل الحديث.',
        },
      ]
    }
  }
  return []
}

// ─── 4. مخالفة الثقات (parcial) — ضعيف بين ثقات ─────────────────────────────
export function detectMukhalafa(links: readonly AnalyzedLink[]): Illah[] {
  const nodes = nodesOf(links)
  if (nodes.length < 3) return []
  const gv = (n: NarratorRecord): number => n.gradeValue ?? 0.5
  const out: Illah[] = []
  for (let i = 1; i < nodes.length - 1; i++) {
    const cur = nodes[i]!
    if (cur.__unknown) continue
    const g = gv(cur)
    // Band distinct from "ضعف شديد" (<0.3): راوٍ ليّن/ضعيف معتدل بين ثقتين.
    if (g >= 0.3 && g < 0.6) {
      const prev = gv(nodes[i - 1]!)
      const next = gv(nodes[i + 1]!)
      if (prev >= 0.75 && next >= 0.75) {
        out.push({
          type: 'مخالفة الثقات (محتملة)',
          severity: 'مؤثر',
          sev: 2,
          icon: '⚖️',
          who: cur.name,
          desc: `«${cur.name}» (درجة ${Math.round(g * 100)}%) أضعف ممّن حوله من الثقات في السند — إن خالفهم في روايته فهي مرجوحة.`,
          remedy:
            'قارن روايته برواية الثقات من نفس الطريق؛ إن خالفهم رُجِّحت روايتهم (شذوذ/مخالفة).',
        })
      }
    }
  }
  return out
}

/** Orchestrator: runs the 4 advanced detectors and concatenates. */
export function detectAdvancedIllal(
  links: readonly AnalyzedLink[],
  db: readonly NarratorRecord[],
  matn: string | null | undefined,
): Illah[] {
  return [
    ...detectQalb(links),
    ...detectMukhalafa(links),
    ...detectTashif(links, db),
    ...detectIdraj(matn),
  ]
}
