/**
 * F12 — tests de los detectores avanzados de علل (قلب، تصحيف، إدراج، مخالفة).
 * Entorno node. Usa fixtures sintéticos de AnalyzedLink + la DB real para تصحيف.
 */
import { describe, it, expect } from 'vitest'
import {
  detectQalb,
  detectIdraj,
  detectMukhalafa,
  detectTashif,
  rasmSkeleton,
  NARRATORS_DB,
  type AnalyzedLink,
  type NarratorRecord,
} from '../../src/engine'

// ─── Fixtures mínimos ──────────────────────────────────────────────────────
function mkNarrator(p: Partial<NarratorRecord> & { name: string }): NarratorRecord {
  return {
    name: p.name,
    layer: p.layer ?? 5,
    birth: p.birth ?? null,
    death: p.death ?? null,
    city: p.city ?? null,
    mudallis: p.mudallis ?? false,
    tadlisLevel: p.tadlisLevel ?? 0,
    ikhtilat: p.ikhtilat ?? null,
    gradeText: p.gradeText ?? 'ثقة',
    gradeValue: p.gradeValue ?? 0.9,
    critiques: p.critiques ?? [],
    teachers: p.teachers ?? [],
    students: p.students ?? [],
    ...(p.__unknown ? { __unknown: true } : {}),
  }
}

function mkLink(student: NarratorRecord, teacher: NarratorRecord): AnalyzedLink {
  return {
    student,
    teacher,
    verb: 'عن',
    meetProb: 0.8,
    meetNote: '',
    meetStatus: 'ok',
    overlapYears: 20,
    hiddenCut: { hidden: false, gap: 0 },
    studentGrade: student.gradeValue,
    teacherGrade: teacher.gradeValue,
    vScore: 0.85,
    tadlisIssue: 'ok',
    ikht: 'ok',
    ikhtNote: '',
    distKm: null,
    geoNote: 'info',
  }
}

describe('detectQalb', () => {
  it('flags when the known relationship is reversed', () => {
    // A روى "عن" B, لكن المعروف أن B تلميذ A (B في students[A] و A في teachers[B]).
    const A = mkNarrator({ name: 'محمد بن سيرين', students: ['أيوب السختياني'] })
    const B = mkNarrator({ name: 'أيوب السختياني', teachers: ['محمد بن سيرين'] })
    const links = [mkLink(A, B)] // dice A ← B (B شيخ A) — معكوس
    const illal = detectQalb(links)
    expect(illal).toHaveLength(1)
    expect(illal[0]!.type).toBe('قلب')
  })

  it('does NOT flag the correct direction', () => {
    const teacher = mkNarrator({ name: 'نافع', students: ['مالك بن أنس'] })
    const student = mkNarrator({ name: 'مالك بن أنس', teachers: ['نافع'] })
    const links = [mkLink(student, teacher)] // student روى عن teacher — صحيح
    expect(detectQalb(links)).toHaveLength(0)
  })

  it('ignores unknown narrators', () => {
    const A = mkNarrator({ name: 'مجهول', __unknown: true, students: ['فلان'] })
    const B = mkNarrator({ name: 'فلان', teachers: ['مجهول'] })
    expect(detectQalb([mkLink(A, B)])).toHaveLength(0)
  })
})

describe('detectMukhalafa', () => {
  it('flags a weak narrator flanked by ثقات', () => {
    const nodes = [
      mkNarrator({ name: 'ثقة1', gradeValue: 0.9 }),
      mkNarrator({ name: 'لين', gradeValue: 0.45 }),
      mkNarrator({ name: 'ثقة2', gradeValue: 0.95 }),
    ]
    const links = [mkLink(nodes[0]!, nodes[1]!), mkLink(nodes[1]!, nodes[2]!)]
    const illal = detectMukhalafa(links)
    expect(illal.some((i) => i.type.includes('مخالفة'))).toBe(true)
  })

  it('does not flag an all-ثقات chain', () => {
    const nodes = [
      mkNarrator({ name: 'أ', gradeValue: 0.95 }),
      mkNarrator({ name: 'ب', gradeValue: 0.9 }),
      mkNarrator({ name: 'ج', gradeValue: 0.92 }),
    ]
    const links = [mkLink(nodes[0]!, nodes[1]!), mkLink(nodes[1]!, nodes[2]!)]
    expect(detectMukhalafa(links)).toHaveLength(0)
  })
})

describe('detectIdraj', () => {
  it('flags an embedded explanatory phrase (يعني mid-matn)', () => {
    const matn = 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى يعني القصد والإرادة'
    const illal = detectIdraj(matn)
    expect(illal).toHaveLength(1)
    expect(illal[0]!.type).toBe('إدراج محتمل')
  })

  it('does not flag a clean matn', () => {
    expect(detectIdraj('إنما الأعمال بالنيات وإنما لكل امرئ ما نوى')).toHaveLength(0)
  })

  it('does not flag too-short matn', () => {
    expect(detectIdraj('يعني')).toHaveLength(0)
  })
})

describe('rasmSkeleton', () => {
  it('maps dotting-confusable letters to the same skeleton', () => {
    // ب ت ث ن ي → mismo grupo de dientes → todas al mismo representante
    expect(rasmSkeleton('بتثني')).toBe(rasmSkeleton('تنبيث'))
    // حُريز / جريز comparten rasm (ح/ج mismo grupo, ر, ي, ز)
    expect(rasmSkeleton('حريز')).toBe(rasmSkeleton('جريز'))
  })

  it('distinguishes genuinely different rasm', () => {
    expect(rasmSkeleton('مالك')).not.toBe(rasmSkeleton('نافع'))
  })
})

describe('detectTashif (against real DB)', () => {
  it('returns an array without throwing on the real DB', () => {
    const a = NARRATORS_DB.find((n) => n.name.includes('مالك'))!
    const b = NARRATORS_DB.find((n) => n.name.includes('نافع'))!
    const links = [mkLink(a, b)]
    const illal = detectTashif(links, NARRATORS_DB)
    expect(Array.isArray(illal)).toBe(true)
    for (const il of illal) expect(il.type).toBe('تصحيف محتمل')
  })

  it('flags a synthetic same-rasm confusable pair', () => {
    const node = mkNarrator({ name: 'حُرَيز' })
    const confusable = mkNarrator({ name: 'جُرَيز' })
    const links = [mkLink(node, mkNarrator({ name: 'شيخ' }))]
    const db = [node, confusable]
    const illal = detectTashif(links, db)
    expect(illal.some((i) => i.who === 'حُرَيز')).toBe(true)
  })
})
