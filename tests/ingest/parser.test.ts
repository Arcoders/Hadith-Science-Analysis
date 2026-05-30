/**
 * Tests del pipeline de ingestión sobre un mock fixture estilo الشاملة.
 *
 * Cuando el usuario provea taqrib-tahdhib.txt real, estos tests siguen
 * validando que la lógica de parsing no se rompió.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseTaqrib, segmentEntries } from '../../scripts/ingest-narrators/parse.mts'
import {
  extractLayer,
  extractDeathYear,
  extractBirthYear,
  extractCity,
  extractGradeText,
  extractName,
  parseArabicYearWords,
} from '../../scripts/ingest-narrators/extract.mts'
import { classifyRecords } from '../../scripts/ingest-narrators/validate.mts'
import { preprocessCorpus } from '../../scripts/ingest-narrators/helpers.mts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const MOCK = readFileSync(resolve(__dirname, 'fixtures/taqrib-mock.txt'), 'utf-8')

describe('preprocessCorpus', () => {
  it('strips Shamela page markers and normalizes digits', () => {
    const out = preprocessCorpus('[ص ١٢٣]\n3328 - اسم ١٢٣\n(ج 1 ص 200)\nنص')
    expect(out).not.toContain('[ص')
    expect(out).not.toContain('(ج')
    expect(out).toContain('3328')
    expect(out).toContain('123')
  })

  it('strips BOM', () => {
    const out = preprocessCorpus('﻿hello')
    expect(out.startsWith('﻿')).toBe(false)
  })

  it('normalizes Arabic-Indic digits to Western', () => {
    expect(preprocessCorpus('٢٠١٩')).toBe('2019')
  })
})

describe('segmentEntries', () => {
  it('finds all 11 entries in the mock fixture', () => {
    const segments = segmentEntries(MOCK)
    expect(segments.length).toBe(11)
  })

  it('preserves entry numbers correctly', () => {
    const segments = segmentEntries(MOCK)
    const nums = segments.map((s) => s.entry).sort((a, b) => a - b)
    expect(nums).toEqual([1, 1234, 2451, 3328, 4078, 4685, 5418, 5678, 5703, 7559, 9999])
  })
})

describe('field extractors', () => {
  it('extractLayer: maps Arabic ordinals correctly', () => {
    expect(extractLayer('من العاشرة')).toBe(10)
    expect(extractLayer('من السادسة')).toBe(6)
    expect(extractLayer('من السابعة')).toBe(7)
    expect(extractLayer('من الثانية')).toBe(2)
    expect(extractLayer('صحابي')).toBe(1)
    expect(extractLayer('كبار التابعين')).toBe(2)
    expect(extractLayer('texto sin layer')).toBeNull()
  })

  it('extractDeathYear: parses digits', () => {
    expect(extractDeathYear('مات سنة 198')).toBe(198)
    expect(extractDeathYear('توفي سنة 211')).toBe(211)
    expect(extractDeathYear('ت 219')).toBe(219)
  })

  it('extractDeathYear: parses Arabic word forms', () => {
    expect(extractDeathYear('مات سنة تسع عشرة')).toBe(19)
    expect(parseArabicYearWords('تسع عشرة')).toBe(19)
  })

  it('extractBirthYear: parses digits', () => {
    expect(extractBirthYear('ولد سنة 107')).toBe(107)
  })

  it('extractCity: maps nisbah correctly', () => {
    expect(extractCity('المكي نزيل مكة')).toBe('مكة')
    expect(extractCity('المدني')).toBe('المدينة')
    expect(extractCity('الكوفي')).toBe('الكوفة')
    expect(extractCity('الصنعاني')).toBe('اليمن')
    expect(extractCity('texto sin nisbah')).toBeNull()
  })

  it('extractGradeText: picks longest match', () => {
    expect(extractGradeText('ثقة حافظ فقيه')).toBe('ثقة حافظ')
    expect(extractGradeText('ثقة')).toBe('ثقة')
    expect(extractGradeText('متروك الحديث')).toBe('متروك الحديث')
    expect(extractGradeText('ضعيف')).toBe('ضعيف')
    expect(extractGradeText('مجهول الحال')).toBe('مجهول الحال')
  })

  it('extractName: strips numeric prefix and takes until comma', () => {
    expect(extractName('3328 - عبد الله بن الزبير، أبو بكر')).toBe('عبد الله بن الزبير')
    expect(extractName('2451 - سفيان بن عيينة')).toBe('سفيان بن عيينة')
  })
})

describe('parseTaqrib end-to-end on mock', () => {
  const records = parseTaqrib(MOCK)

  it('produces 11 records', () => {
    expect(records.length).toBe(11)
  })

  it('Hamīdī entry parses correctly', () => {
    const hamidi = records.find((r) => r.entry === 3328)!
    expect(hamidi.name).toBe('عبد الله بن الزبير بن عيسى بن عبيد الله بن أسامة القرشي الأسدي')
    expect(hamidi.layer).toBe(10)
    expect(hamidi.gradeText).toBe('ثقة حافظ')
    expect(hamidi.death).toBe(19)
    expect(hamidi.city).toBe('مكة')
  })

  it('Sufyān ibn ʿUyaynah parses correctly', () => {
    const sufyan = records.find((r) => r.entry === 2451)!
    expect(sufyan.layer).toBe(6)
    expect(sufyan.gradeText).toBe('ثقة حافظ')
    expect(sufyan.death).toBe(198)
    expect(sufyan.city).toBe('مكة')
  })

  it('Yaḥyā al-Anṣārī parses correctly', () => {
    const yahya = records.find((r) => r.entry === 7559)!
    expect(yahya.layer).toBe(5)
    expect(yahya.gradeText).toBe('ثقة ثبت')
    expect(yahya.death).toBe(143)
    expect(yahya.city).toBe('المدينة')
  })

  it('weak narrator (الواهي) parses with ضعيف grade', () => {
    const weak = records.find((r) => r.entry === 9999)!
    expect(weak.gradeText).toBe('ضعيف')
    expect(weak.layer).toBe(8)
    expect(weak.death).toBe(240)
  })
})

describe('classifyRecords', () => {
  const records = parseTaqrib(MOCK)
  const { valid, review, rejected } = classifyRecords(records)

  it('most mock entries are valid (≥80%)', () => {
    const validRate = valid.length / records.length
    expect(validRate).toBeGreaterThanOrEqual(0.8)
  })

  it('no entry is rejected (mock is clean)', () => {
    expect(rejected).toEqual([])
  })

  it('review pool contains reasons for any flagged entry', () => {
    for (const r of review) {
      expect(r.issues.length).toBeGreaterThan(0)
    }
  })
})
