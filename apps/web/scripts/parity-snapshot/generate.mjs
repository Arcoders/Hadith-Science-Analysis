/**
 * scripts/parity-snapshot/generate.mjs
 *
 * Loads the legacy JS engine (c:/SONA/js/{config,narrators,engine}.js) in jsdom,
 * runs a deterministic suite of 200+ cases through the full pipeline
 * (parseIsnad → analyzeLink → breakdown → overall → classifyHadith → detectIllal),
 * and writes the canonical output to tests/fixtures/parity/cases.json.
 *
 * The TS port (F2) must reproduce this output bit-for-bit (±0.01 float tolerance).
 *
 * Determinism: a seeded mulberry32 PRNG replaces Math.random per case during input
 * generation. After inputs are built, Math.random is locked — any analysis function
 * that calls it throws (none should).
 */
import { JSDOM } from 'jsdom'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SOURCE_DIR = resolve(__dirname, '../../../SONA/js')
const OUT_DIR = resolve(__dirname, '../../tests/fixtures/parity')
const OUT_FILE = join(OUT_DIR, 'cases.json')

// ─── Seeded PRNG (mulberry32) ────────────────────────────────────────────
function mulberry32(seed) {
  let s = seed >>> 0
  return function () {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ─── Boot JSDOM with the legacy scripts ──────────────────────────────────
const sources = ['config.js', 'narrators.js', 'engine.js'].map((f) => ({
  file: f,
  src: readFileSync(join(SOURCE_DIR, f), 'utf-8'),
}))

const inlineScripts = sources.map((s) => `<script>${s.src}</script>`).join('\n')
const dom = new JSDOM(`<!doctype html><html><body>${inlineScripts}</body></html>`, {
  runScripts: 'dangerously',
})
const { window } = dom

if (!window.ENGINE || !window.EngineUtils || !window.APP_CONFIG || !window.NARRATORS) {
  throw new Error('legacy globals missing after script injection')
}

// ─── Pipeline runner ─────────────────────────────────────────────────────
function runCase(input) {
  const parsed = window.EngineUtils.parseIsnad(input.isnad)
  const links = parsed.links.map((l) => window.ENGINE.analyzeLink(l))
  const breakdown = window.ENGINE.breakdown(links, input.matn)
  const score = window.ENGINE.overall(links, input.matn)
  const classify = window.ENGINE.classifyHadith(score, breakdown)
  const illal = window.ENGINE.detectIllal(links, input.matn)

  return {
    parse: {
      namesOrdered: parsed.namesOrdered,
      links: parsed.links,
      isnadText: parsed.isnadText,
    },
    links: links.map((l) => ({
      studentName: l.student.name,
      studentUnknown: Boolean(l.student.__unknown),
      teacherName: l.teacher.name,
      teacherUnknown: Boolean(l.teacher.__unknown),
      verb: l.verb,
      meetProb: l.meetProb,
      meetNote: l.meetNote,
      meetStatus: l.meetStatus,
      overlapYears: l.overlapYears,
      hiddenCut: {
        hidden: l.hiddenCut.hidden,
        gap: l.hiddenCut.gap,
        note: l.hiddenCut.note ?? null,
      },
      studentGrade: l.studentGrade,
      teacherGrade: l.teacherGrade,
      vScore: l.vScore,
      tadlisIssue: l.tadlisIssue,
      ikht: l.ikht,
      ikhtNote: l.ikhtNote ?? '',
      distKm: l.distKm,
      geoNote: l.geoNote,
    })),
    breakdown: {
      meet: breakdown.meet,
      rijalScore: breakdown.rijalScore,
      isnadIntegrity: breakdown.isnadIntegrity,
      mScore: breakdown.mScore,
      extras: breakdown.extras,
      matnNotes: breakdown.matnNotes ?? [],
    },
    score,
    classify,
    illal: illal.map((i) => ({
      type: i.type,
      severity: i.severity,
      sev: i.sev,
      icon: i.icon,
      who: i.who,
      desc: i.desc,
      remedy: i.remedy,
    })),
  }
}

// ─── Hand-crafted canonical cases (deterministic, no PRNG) ───────────────
const handCrafted = [
  {
    id: 'hand-golden-silsilatudhdhahab',
    kind: 'hand-golden',
    note: 'سلسلة الذهب — مالك عن نافع عن ابن عمر',
    input: {
      isnad: 'حدثنا إسحاق بن راهويه حدثنا مالك بن أنس عن نافع مولى ابن عمر عن عبد الله بن عمر قال:',
      matn: 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى.',
    },
  },
  {
    id: 'hand-bukhari-first-hadith',
    kind: 'hand-golden',
    note: 'إنما الأعمال بالنيات (البخاري ١)',
    input: {
      isnad:
        'حدثنا الحميدي عبد الله بن الزبير قال حدثنا سفيان قال حدثنا يحيى بن سعيد الأنصاري عن محمد بن إبراهيم التيمي عن علقمة بن وقاص الليثي عن عمر بن الخطاب قال:',
      matn: 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى فمن كانت هجرته إلى الله ورسوله فهجرته إلى الله ورسوله',
    },
  },
  {
    id: 'hand-empty-isnad',
    kind: 'hand-edge',
    note: 'إسناد فارغ — edge case',
    input: { isnad: '', matn: '' },
  },
  {
    id: 'hand-single-name',
    kind: 'hand-edge',
    note: 'اسم وحيد بلا صيغة',
    input: { isnad: 'مالك بن أنس', matn: 'متن قصير' },
  },
  {
    id: 'hand-unknown-narrators',
    kind: 'hand-edge',
    note: 'رواة مجهولون كلياً',
    input: {
      isnad: 'حدثنا فلان بن فلان حدثنا علان بن علان عن مجهول بن مجهول قال:',
      matn: 'متن مجهول',
    },
  },
  {
    id: 'hand-with-tashkeel',
    kind: 'hand-edge',
    note: 'إسناد مع تشكيل كامل',
    input: {
      isnad: 'حَدَّثَنَا مَالِكُ بْنُ أَنَسٍ عَنْ نَافِعٍ عَنْ ابْنِ عُمَرَ قَالَ:',
      matn: 'مَتْنٌ مُشَكَّلٌ',
    },
  },
  {
    id: 'hand-mudallis-with-an',
    kind: 'hand-edge',
    note: 'مدلس بصيغة «عن» — مفترض كشف العلة',
    input: {
      isnad: 'حدثنا قتيبة بن سعيد عن الأعمش عن إبراهيم النخعي قال:',
      matn: 'متن مختصر',
    },
  },
  {
    id: 'hand-broken-chain-layer-gap',
    kind: 'hand-edge',
    note: 'فجوة طبقات كبيرة — انقطاع خفي',
    input: {
      isnad: 'حدثنا أبو هريرة عن مالك بن أنس قال:',
      matn: 'متن',
    },
  },
]

// ─── Seeded synthetic generation via buildChain ──────────────────────────
function generateSeeded(kind, count, baseSeed, params) {
  const cases = []
  for (let i = 0; i < count; i++) {
    window.Math.random = mulberry32(baseSeed + i)
    const len = params.len
    const { isnad } = window.EngineUtils.buildChain(len, params)
    const matn = window.EngineUtils.randomMatn(params.mLen, params.pNums)
    cases.push({ id: `${kind}-${String(i + 1).padStart(3, '0')}`, kind, input: { isnad, matn } })
  }
  return cases
}

const golden = generateSeeded('synthetic-golden', 50, 1_000_000, {
  len: 5,
  pAn: 25,
  pSam: 75,
  pMud: 5,
  pCut: 0,
  pFar: 5,
  mLen: 80,
  pNums: 3,
})

const broken = generateSeeded('synthetic-broken', 50, 2_000_000, {
  len: 6,
  pAn: 95,
  pSam: 5,
  pMud: 70,
  pCut: 80,
  pFar: 80,
  mLen: 100,
  pNums: 8,
})

const random = generateSeeded('synthetic-random', 100, 3_000_000, {
  len: 4,
  pAn: 50,
  pSam: 50,
  pMud: 30,
  pCut: 30,
  pFar: 30,
  mLen: 70,
  pNums: 5,
})

const allCases = [...handCrafted, ...golden, ...broken, ...random]

// Lock Math.random — analysis functions must not depend on it
window.Math.random = () => {
  throw new Error('Math.random called during analysis — engine is non-deterministic!')
}

// ─── Run all cases ───────────────────────────────────────────────────────
const t0 = Date.now()
const results = allCases.map((c) => ({ ...c, output: runCase(c.input) }))
const elapsed = Date.now() - t0

// ─── Stable serialization (sorted keys for reproducible diffs) ───────────
function stableStringify(value) {
  return JSON.stringify(
    value,
    (_k, v) => {
      if (v && typeof v === 'object' && !Array.isArray(v) && v.constructor === Object) {
        return Object.fromEntries(
          Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        )
      }
      return v
    },
    2,
  )
}

mkdirSync(OUT_DIR, { recursive: true })
writeFileSync(OUT_FILE, stableStringify(results) + '\n', 'utf-8')

console.log(`✓ ${results.length} cases (${elapsed} ms) → ${OUT_FILE}`)
console.log(`  hand-crafted: ${handCrafted.length}`)
console.log(`  synthetic-golden: ${golden.length}`)
console.log(`  synthetic-broken: ${broken.length}`)
console.log(`  synthetic-random: ${random.length}`)
