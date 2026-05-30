/**
 * Parity test contra tests/fixtures/parity/cases.json.
 *
 * Este es el GATE BLOQUEANTE de F2: el motor TS debe producir el MISMO output
 * que el JS original para los 208 casos del snapshot. Cualquier divergencia
 * falla el build.
 *
 * Tolerancias:
 *  - Scores numéricos: ±0.01 (floating-point)
 *  - Strings: exactas
 *  - parse.links / parse.namesOrdered: cero tolerancia
 *  - illal: mismo set de `type` (orden por sev preservado por sort estable)
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ENGINE_ORIGINAL as ENGINE, parseIsnad } from '@/engine'

const __dirname = dirname(fileURLToPath(import.meta.url))
const FIXTURE = resolve(__dirname, '../fixtures/parity/cases.json')

interface SnapshotLink {
  studentName: string
  studentUnknown: boolean
  teacherName: string
  teacherUnknown: boolean
  verb: string
  meetProb: number
  meetNote: string
  meetStatus: string
  overlapYears: number
  hiddenCut: { hidden: boolean; gap: number; note: string | null }
  studentGrade: number
  teacherGrade: number
  vScore: number
  tadlisIssue: string
  ikht: string
  ikhtNote: string
  distKm: number | null
  geoNote: string
}

interface SnapshotIllah {
  type: string
  severity: string
  sev: number
  icon: string
  who: string
  desc: string
  remedy: string
}

interface SnapshotCase {
  id: string
  kind: string
  note?: string
  input: { isnad: string; matn: string }
  output: {
    parse: {
      namesOrdered: string[]
      links: Array<{ student: string; teacher: string; verb: string }>
      isnadText: string
    }
    links: SnapshotLink[]
    breakdown: {
      meet: number
      rijalScore: number
      isnadIntegrity: number
      mScore: number
      extras: number
      matnNotes: string[]
    }
    score: number
    classify: string
    illal: SnapshotIllah[]
  }
}

const TOLERANCE = 0.01

const cases = JSON.parse(readFileSync(FIXTURE, 'utf-8')) as SnapshotCase[]

function approx(actual: number, expected: number, tol = TOLERANCE): boolean {
  if (Number.isNaN(actual) && Number.isNaN(expected)) return true
  if (!Number.isFinite(actual) || !Number.isFinite(expected)) return actual === expected
  return Math.abs(actual - expected) <= tol
}

describe('engine parity vs cases.json', () => {
  it('loads at least 200 cases', () => {
    expect(cases.length).toBeGreaterThanOrEqual(200)
  })

  describe.each(cases)('$id ($kind)', (c) => {
    const parsed = parseIsnad(c.input.isnad)
    const links = parsed.links.map((l) => ENGINE.analyzeLink(l))
    const breakdown = ENGINE.breakdown(links, c.input.matn)
    const score = ENGINE.overall(links, c.input.matn)
    const classify = ENGINE.classifyHadith(score, breakdown)
    const illal = ENGINE.detectIllal(links, c.input.matn)

    it('parse.namesOrdered matches exactly', () => {
      expect(parsed.namesOrdered).toEqual(c.output.parse.namesOrdered)
    })

    it('parse.links matches exactly', () => {
      expect(parsed.links).toEqual(c.output.parse.links)
    })

    it('parse.isnadText matches exactly', () => {
      expect(parsed.isnadText).toEqual(c.output.parse.isnadText)
    })

    it(`links count = ${c.output.links.length}`, () => {
      expect(links.length).toBe(c.output.links.length)
    })

    c.output.links.forEach((expectedLink, idx) => {
      it(`link[${idx}] matches`, () => {
        const actual = links[idx]!
        expect(actual.student.name).toBe(expectedLink.studentName)
        expect(Boolean(actual.student.__unknown)).toBe(expectedLink.studentUnknown)
        expect(actual.teacher.name).toBe(expectedLink.teacherName)
        expect(Boolean(actual.teacher.__unknown)).toBe(expectedLink.teacherUnknown)
        expect(actual.verb).toBe(expectedLink.verb)
        expect(approx(actual.meetProb, expectedLink.meetProb)).toBe(true)
        expect(actual.meetNote).toBe(expectedLink.meetNote)
        expect(actual.meetStatus).toBe(expectedLink.meetStatus)
        expect(actual.overlapYears).toBe(expectedLink.overlapYears)
        expect(actual.hiddenCut.hidden).toBe(expectedLink.hiddenCut.hidden)
        expect(actual.hiddenCut.gap).toBe(expectedLink.hiddenCut.gap)
        expect(actual.hiddenCut.note ?? null).toBe(expectedLink.hiddenCut.note)
        expect(approx(actual.studentGrade, expectedLink.studentGrade)).toBe(true)
        expect(approx(actual.teacherGrade, expectedLink.teacherGrade)).toBe(true)
        expect(approx(actual.vScore, expectedLink.vScore)).toBe(true)
        expect(actual.tadlisIssue).toBe(expectedLink.tadlisIssue)
        expect(actual.ikht).toBe(expectedLink.ikht)
        expect(actual.ikhtNote).toBe(expectedLink.ikhtNote)
        expect(actual.distKm).toBe(expectedLink.distKm)
        expect(actual.geoNote).toBe(expectedLink.geoNote)
      })
    })

    it('breakdown numeric fields match', () => {
      expect(approx(breakdown.meet, c.output.breakdown.meet)).toBe(true)
      expect(approx(breakdown.rijalScore, c.output.breakdown.rijalScore)).toBe(true)
      expect(approx(breakdown.isnadIntegrity, c.output.breakdown.isnadIntegrity)).toBe(true)
      expect(approx(breakdown.mScore, c.output.breakdown.mScore)).toBe(true)
      expect(approx(breakdown.extras, c.output.breakdown.extras)).toBe(true)
    })

    it('breakdown.matnNotes match', () => {
      expect(breakdown.matnNotes ?? []).toEqual(c.output.breakdown.matnNotes)
    })

    it(`score = ${c.output.score}`, () => {
      // Score es Math.round(...) → debe ser exacto (no tolerancia)
      expect(score).toBe(c.output.score)
    })

    it(`classify = ${c.output.classify}`, () => {
      expect(classify).toBe(c.output.classify)
    })

    it('illal types and severities match', () => {
      expect(illal.length).toBe(c.output.illal.length)
      illal.forEach((actual, i) => {
        const exp = c.output.illal[i]!
        expect(actual.type).toBe(exp.type)
        expect(actual.severity).toBe(exp.severity)
        expect(actual.sev).toBe(exp.sev)
        expect(actual.icon).toBe(exp.icon)
        expect(actual.who).toBe(exp.who)
        expect(actual.desc).toBe(exp.desc)
        expect(actual.remedy).toBe(exp.remedy)
      })
    })
  })
})
