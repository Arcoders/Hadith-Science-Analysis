/**
 * analyzeVariants (F14) — كشف الشذوذ ومخالفة الثقات بمقارنة الروايات.
 *
 * الشذوذ هو dual of المتابعة (F13): بينما تتفق الطرق فتتقوّى (متابعة)، إذا
 * اختلفت فإحداها شاذة. المنهج:
 *
 *   1. نُجمّع الروايات في عناقيد حسب تشابه المتن (jaccard).
 *   2. العنقود المحفوظ = الأكثر عدداً (وعند التساوي: الأقوى رجالاً).
 *   3. كل عنقود مخالف للمحفوظ: روايته مرجوحة.
 *        - إن كان راويه ثقة (rijalScore ≥ 0.75) → «شذوذ» (ثقة خالف من هو أوثق/أكثر).
 *        - إن كان دون ذلك → «مخالفة الثقات / منكر».
 *
 * Requires ≥ 2 روايات. If they all agree (عنقود واحد) → لا شذوذ (ذلك متابعة).
 */
import type { Engine } from './scoring/Engine'
import { analyzeHadith, type AnalysisInput, type AnalysisResult } from './analyze'
import { matnJaccard } from './multichain'
import type { Illah } from './types'

const MERGE_JACCARD = 0.55 // عتبة ضمّ رواية لعنقود قائم
const THIQA_FLOOR = 0.75 // rijalScore يُعدّ معه الراوي ثقة

export interface VariantCluster {
  /** Indices of the روايات in this عنقود. */
  members: number[]
  /** Representative متن (that of the first رواية in the عنقود). */
  repMatn: string
  /** Average rijalScore of the عنقود (strength of its رجال). */
  avgRijal: number
  /** Average score. */
  avgScore: number
}

export interface VariantResult {
  chains: AnalysisResult[]
  clusters: VariantCluster[]
  /** Index of the عنقود المحفوظ (−1 if no data). */
  preservedIndex: number
  /** Detected شذوذ/مخالفة علل. */
  illal: Illah[]
  notes: string[]
}

function clusterByMatn(chains: readonly AnalysisResult[]): VariantCluster[] {
  const clusters: { members: number[]; rep: AnalysisResult }[] = []
  chains.forEach((c, i) => {
    let placed = false
    for (const cl of clusters) {
      if (matnJaccard(c.matn, cl.rep.matn) >= MERGE_JACCARD) {
        cl.members.push(i)
        placed = true
        break
      }
    }
    if (!placed) clusters.push({ members: [i], rep: c })
  })
  return clusters.map((cl) => {
    const rijal = cl.members.map((m) => chains[m]!.breakdown.rijalScore)
    const scores = cl.members.map((m) => chains[m]!.score)
    return {
      members: cl.members,
      repMatn: cl.rep.matn,
      avgRijal: rijal.reduce((a, b) => a + b, 0) / rijal.length,
      avgScore: scores.reduce((a, b) => a + b, 0) / scores.length,
    }
  })
}

/** المحفوظ = الأكثر عدداً، ثم الأقوى رجالاً، ثم الأعلى درجة. */
function pickPreserved(clusters: readonly VariantCluster[]): number {
  let best = 0
  for (let i = 1; i < clusters.length; i++) {
    const c = clusters[i]!
    const b = clusters[best]!
    if (
      c.members.length > b.members.length ||
      (c.members.length === b.members.length && c.avgRijal > b.avgRijal) ||
      (c.members.length === b.members.length &&
        c.avgRijal === b.avgRijal &&
        c.avgScore > b.avgScore)
    ) {
      best = i
    }
  }
  return best
}

/** Representative name of the most distinctive راوي of a طريق (first طالب). */
function reporterName(r: AnalysisResult): string {
  return r.links[0]?.student.name ?? 'الراوي'
}

export function analyzeVariants(engine: Engine, inputs: readonly AnalysisInput[]): VariantResult {
  const chains = inputs.filter((c) => c.isnad.trim()).map((c) => analyzeHadith(engine, c))

  if (chains.length < 2) {
    return {
      chains,
      clusters: chains.length ? clusterByMatn(chains) : [],
      preservedIndex: chains.length ? 0 : -1,
      illal: [],
      notes: ['كشف الشذوذ يحتاج روايتين فأكثر للمقارنة.'],
    }
  }

  const clusters = clusterByMatn(chains)
  const preservedIndex = pickPreserved(clusters)
  const preserved = clusters[preservedIndex]!

  // A single عنقود → agreement, no شذوذ.
  if (clusters.length === 1) {
    return {
      chains,
      clusters,
      preservedIndex,
      illal: [],
      notes: ['اتفقت الروايات على متنٍ واحد — لا شذوذ؛ بل هي متابعات يُقوّي بعضها بعضاً.'],
    }
  }

  const illal: Illah[] = []
  const notes: string[] = []
  notes.push(
    `العنقود المحفوظ يضمّ ${preserved.members.length} ${preserved.members.length === 1 ? 'رواية' : 'روايات'} (رجاله ${Math.round(preserved.avgRijal * 100)}%).`,
  )

  clusters.forEach((cl, ci) => {
    if (ci === preservedIndex) return
    // Is the محفوظ more numerous or stronger? → this عنقود is outweighed.
    const dominatedByCount = preserved.members.length > cl.members.length
    const dominatedByRijal =
      preserved.members.length === cl.members.length && preserved.avgRijal >= cl.avgRijal
    if (!dominatedByCount && !dominatedByRijal) return

    for (const m of cl.members) {
      const chain = chains[m]!
      const isThiqa = chain.breakdown.rijalScore >= THIQA_FLOOR
      const j = matnJaccard(chain.matn, preserved.repMatn)
      if (isThiqa) {
        illal.push({
          type: 'شذوذ',
          severity: 'قادح',
          sev: 3,
          icon: '🌗',
          who: `${reporterName(chain)} (الطريق ${m + 1})`,
          desc: `رواية ثقة خالف بها ما رواه ${preserved.members.length > cl.members.length ? 'الأكثر عدداً' : 'من هو أوثق'} (تشابه المتن مع المحفوظ ${Math.round(j * 100)}%) — فروايته شاذّة والمحفوظ خلافها.`,
          remedy: 'تُرجَّح رواية الجماعة/الأوثق، وتُعَدّ هذه الرواية شاذّة لا يُحتجّ بها.',
        })
      } else {
        illal.push({
          type: 'مخالفة الثقات',
          severity: 'قادح',
          sev: 3,
          icon: '⚖️',
          who: `${reporterName(chain)} (الطريق ${m + 1})`,
          desc: `راوٍ دون الثقات (رجال الطريق ${Math.round(chain.breakdown.rijalScore * 100)}%) خالف رواية الثقات — فروايته منكرة.`,
          remedy: 'رواية الثقات هي المحفوظة؛ وهذه الرواية منكرة مردودة لمخالفتها.',
        })
      }
    }
  })

  if (!illal.length) {
    notes.push('اختلفت الروايات لكن دون ترجيحٍ واضح — قد يكون اضطراباً يحتاج مزيد بحث.')
  }

  return { chains, clusters, preservedIndex, illal, notes }
}
