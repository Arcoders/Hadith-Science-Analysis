/**
 * Engine — orquestador de análisis. Port literal de engine.js:213-431.
 *
 * Inmutabilidad: los pesos se mutan vía setWeights (igual que JS) pero el
 * estado del engine es interno y reproducible. Para concurrencia (Web Worker
 * en F8), se debe instanciar uno por worker.
 *
 * Inyección de DB: el engine recibe el NARRATORS_DB por constructor para
 * facilitar test isolation (vs el global window.NARRATORS del JS original).
 */
import type {
  AnalyzedLink,
  Breakdown,
  CalibrationProfile,
  ClassifyThresholds,
  HadithGrade,
  Illah,
  NarratorRecord,
  ParsedLink,
  Weights,
  MeetStatus,
  GeoNote,
} from '../types'
import { GEO, DEFAULT_PROFILE } from '../constants'
import { bestNarratorMatch } from '../matching/bestMatch'
import { computeWeightedGrade } from '../matching/grades'
import { stripTashkeel } from '../matching/normalize'
import { haversine } from './geometry'
import { verbScore } from './verb'
import { meetingProbability, hiddenCutCheck, ikhtilatCheck } from './meeting'
import { analyzeMatn } from '../parser/matn'
import { detectAdvancedIllal } from '../illal/detectors'

export class Engine {
  private weights: Weights
  private thresholds: ClassifyThresholds
  private readonly db: readonly NarratorRecord[]

  constructor(db: readonly NarratorRecord[], profile: CalibrationProfile = DEFAULT_PROFILE) {
    this.db = db
    this.weights = { ...profile.weights }
    this.thresholds = { ...profile.thresholds }
  }

  getWeights(): Weights {
    return { ...this.weights }
  }

  getThresholds(): ClassifyThresholds {
    return { ...this.thresholds }
  }

  setWeights({ w1, w2, w3, w4, w5 }: Weights): void {
    const s = w1 + w2 + w3 + w4 + w5 || 1
    this.weights = { w1: w1 / s, w2: w2 / s, w3: w3 / s, w4: w4 / s, w5: w5 / s }
  }

  setThresholds(thresholds: ClassifyThresholds): void {
    this.thresholds = { ...thresholds }
  }

  setProfile(profile: CalibrationProfile): void {
    this.setWeights(profile.weights)
    this.setThresholds(profile.thresholds)
  }

  analyzeLink(link: ParsedLink): AnalyzedLink {
    const student = bestNarratorMatch(link.student, this.db)
    const teacher = bestNarratorMatch(link.teacher, this.db)

    const meet = meetingProbability(student, teacher)
    const hidden = hiddenCutCheck(student, teacher)
    const ikh = ikhtilatCheck(student, teacher)

    const studentGrade = computeWeightedGrade(student.critiques)
    const vScore = verbScore(link.verb, student)
    const hasTadlisIssue = student.mudallis && link.verb === 'عن'

    const studentCityGeo = student.city ? GEO[student.city] : undefined
    const teacherCityGeo = teacher.city ? GEO[teacher.city] : undefined
    const dist = studentCityGeo && teacherCityGeo ? haversine(studentCityGeo, teacherCityGeo) : null
    const geoNote: GeoNote = dist != null ? (dist <= 1200 ? 'ok' : 'warn') : 'info'

    let meetStatus: MeetStatus
    const effMeet = meet.prob * (ikh.issue ? 0.7 : 1.0) * (hidden.hidden ? 0.6 : 1.0)
    if (effMeet >= 0.7) meetStatus = 'ok'
    else if (effMeet >= 0.4) meetStatus = 'warn'
    else meetStatus = 'bad'

    return {
      student,
      teacher,
      verb: link.verb,
      meetProb: meet.prob,
      meetNote: meet.note,
      meetStatus,
      overlapYears: meet.overlap || 0,
      hiddenCut: hidden,
      studentGrade,
      teacherGrade: computeWeightedGrade(teacher.critiques),
      vScore,
      tadlisIssue: hasTadlisIssue ? 'bad' : 'ok',
      ikht: ikh.issue ? 'warn' : 'ok',
      ikhtNote: ikh.note || '',
      distKm: dist,
      geoNote,
    }
  }

  breakdown(links: readonly AnalyzedLink[], matn: string | null | undefined): Breakdown {
    if (!links.length) {
      // El JS original NO devuelve matnNotes en este branch. El parity runner
      // normaliza ambos lados con `matnNotes ?? []`.
      return {
        meet: 0,
        rijalScore: 0,
        isnadIntegrity: 0,
        mScore: 0.8,
        extras: 0.8,
        matnNotes: [],
      }
    }

    const meetAvg =
      links.reduce((a, l) => a + l.meetProb * (l.hiddenCut.hidden ? 0.6 : 1.0), 0) / links.length

    const first = links[0]!
    const allNarrators: NarratorRecord[] = [first.student, ...links.map((l) => l.teacher)]
    const rijalScore =
      allNarrators.reduce((a, n) => a + computeWeightedGrade(n.critiques), 0) / allNarrators.length

    const verbAvg = links.reduce((a, l) => a + l.vScore, 0) / links.length
    const tadlisPenalty = links.filter((l) => l.tadlisIssue === 'bad').length / links.length
    const isnadIntegrity = Math.max(0, verbAvg - 0.4 * tadlisPenalty)

    const matnAn = analyzeMatn(matn)
    const mScore = matnAn.score

    const depth = links.length + 1
    const uluw = depth <= 3 ? 1.0 : depth <= 5 ? 0.85 : 0.7
    const firstVerb = first.verb
    const isMusal = links.every((l) => l.verb === firstVerb)
    const isGolden = this.isGoldenChain(links)
    const extras = (uluw + (isMusal ? 1 : 0.8) + (isGolden ? 1 : 0.85)) / 3

    return {
      meet: meetAvg,
      rijalScore,
      isnadIntegrity,
      mScore,
      extras,
      matnNotes: matnAn.notes,
    }
  }

  overall(links: readonly AnalyzedLink[], matn: string | null | undefined): number {
    const b = this.breakdown(links, matn)
    const { w1, w2, w3, w4, w5 } = this.weights
    const raw =
      w1 * b.meet + w2 * b.rijalScore + w3 * b.isnadIntegrity + w4 * b.mScore + w5 * b.extras
    return Math.round(100 * Math.min(1, Math.max(0, raw)))
  }

  isGoldenChain(links: readonly AnalyzedLink[]): boolean {
    if (!links.length) return false
    const first = links[0]!
    const order = [first.student.name, ...links.map((l) => l.teacher.name)].join('→')
    return /مالك.*نافع.*(?:ابن عمر|عبد الله بن عمر)/i.test(stripTashkeel(order))
  }

  classifyHadith(score: number, breakdown: Breakdown): HadithGrade {
    const t = this.thresholds
    if (score >= t.sahih && breakdown.rijalScore >= t.rijalFloor && breakdown.meet >= t.meetFloor)
      return 'صحيح'
    if (score >= t.hasan && breakdown.rijalScore >= t.rijalHasanFloor) return 'حسن'
    if (score >= t.hasanLighairih) return 'حسن لغيره'
    if (score >= t.daif) return 'ضعيف'
    if (score >= t.daifJiddan) return 'ضعيف جداً'
    return 'موضوع'
  }

  detectIllal(analysis: readonly AnalyzedLink[], matn: string | null | undefined): Illah[] {
    const illal: Illah[] = []

    analysis.forEach((link) => {
      // 1. تدليس بالعنعنة
      if (link.tadlisIssue === 'bad') {
        const lvl = link.student.tadlisLevel || 1
        illal.push({
          type: 'تدليس بالعنعنة',
          severity: lvl >= 3 ? 'قادح' : 'مؤثر',
          sev: lvl >= 3 ? 3 : 2,
          icon: '⚠️',
          who: link.student.name,
          desc: `${link.student.name} مدلّس (مستوى ${lvl}) ويروي بـ«${link.verb}» دون تصريح بالسماع.`,
          remedy: 'يُشترط وجود رواية صريحة بـ«حدثنا/سمعت» لهذه الوصلة بعينها لرفع الإشكال.',
        })
      }

      // 2. انقطاع محتمل
      if (link.meetStatus === 'bad') {
        illal.push({
          type: 'انقطاع',
          severity: 'قادح',
          sev: 3,
          icon: '✂️',
          who: `${link.student.name} ← ${link.teacher.name}`,
          desc: `ضعف احتمالية اللقاء (${Math.round(link.meetProb * 100)}%). التداخل: ${link.overlapYears} سنة.`,
          remedy: 'يُعدّ السند منقطعاً ما لم يثبت اللقاء بدليل خارجي (سفر، رحلة، تصريح نقاد).',
        })
      }

      // 3. انقطاع خفي
      if (link.hiddenCut?.hidden) {
        illal.push({
          type: 'انقطاع خفي / إرسال',
          severity: 'محتمل',
          sev: 2,
          icon: '🔍',
          who: `${link.student.name} ← ${link.teacher.name}`,
          desc: link.hiddenCut.note ?? '',
          remedy: 'راجع قائمة مشايخ الراوي الموثّقة، وانظر هل ذكر النقاد لقاءه بهذا الشيخ.',
        })
      }

      // 4. اختلاط
      if (link.ikht === 'warn') {
        illal.push({
          type: 'اختلاط',
          severity: 'مؤثر',
          sev: 2,
          icon: '🌀',
          who: link.teacher.name,
          desc: `${link.teacher.name} اختلط. ${link.ikhtNote}`,
          remedy: 'تُقدَّم رواية من روى عنه قبل الاختلاط، وتُنظر شهادة تلاميذه الضابطين.',
        })
      }

      // 5. ضعف شديد
      const sgv = link.student.gradeValue ?? 0.5
      if (sgv < 0.3) {
        illal.push({
          type: 'ضعف شديد في الراوي',
          severity: 'قادح',
          sev: 3,
          icon: '❌',
          who: link.student.name,
          desc: `${link.student.name}: «${link.student.gradeText}» — درجة: ${Math.round(sgv * 100)}%.`,
          remedy: 'يُحكم بضعف الحديث ما لم يتابعه ثقة من طريق أخرى.',
        })
      }

      // 6. جهالة
      if (link.student.__unknown) {
        illal.push({
          type: 'جهالة',
          severity: 'مؤثر',
          sev: 2,
          icon: '❓',
          who: link.student.name,
          desc: `«${link.student.name}» غير موجود في قاعدة الرواة.`,
          remedy: 'المجهول لا تُقبل روايته ما لم يُوثَّقه إمامان أو أكثر.',
        })
      }
    })

    // 7. متن طويل جداً
    if (matn && matn.length > 800) {
      illal.push({
        type: 'غرابة في المتن',
        severity: 'محتمل',
        sev: 1,
        icon: '📜',
        who: 'المتن',
        desc: `المتن طويل بشكل غير معهود (${matn.length} حرف) — قد يدل على الإدراج أو الاضطراب.`,
        remedy: 'قارن المتن برواياته الأخرى للكشف عن الإدراج أو الزيادة المدرجة.',
      })
    }

    return illal.sort((a, b) => b.sev - a.sev)
  }

  /**
   * علل base (parity-frozen) + detectores avanzados de F12 (قلب، تصحيف، إدراج،
   * مخالفة الثقات الجزئية). Es lo que consume la UI (`analyzeHadith`); el parity
   * test sigue usando `detectIllal` directo, así que no se ve afectado.
   */
  detectIllalExtended(analysis: readonly AnalyzedLink[], matn: string | null | undefined): Illah[] {
    const base = this.detectIllal(analysis, matn)
    const advanced = detectAdvancedIllal(analysis, this.db, matn)
    return [...base, ...advanced].sort((a, b) => b.sev - a.sev)
  }
}
