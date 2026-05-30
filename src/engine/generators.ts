/**
 * Generadores de أسانيد y متون sintéticos. Port literal de engine.js:436-512.
 *
 * Solo se usan en tests / batch run. La generación es estocástica (depende de
 * Math.random); el parity runner los inyecta tras seedear Math.random.
 */
import type { NarratorRecord } from './types'
import { WORDS, DIACS, GEO } from './constants'

export function choice<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!
}

export function chance(pct: number): boolean {
  return Math.random() * 100 < pct
}

export function randInt(a: number, b: number): number {
  return Math.floor(Math.random() * (b - a + 1)) + a
}

export interface GeneratorParams {
  pAn: number
  pSam: number
  pMud: number
  pCut: number
  pFar: number
}

export function randomNarratorFromDB(
  db: readonly NarratorRecord[],
  tweak: { forceUnknown?: boolean; forceMudallis?: boolean; forceFar?: boolean } = {},
): NarratorRecord {
  const base = JSON.parse(JSON.stringify(choice(db))) as NarratorRecord
  if (tweak.forceUnknown) {
    return Object.assign(base, {
      name: 'راوٍ مجهول',
      gradeValue: 0.35,
      mudallis: true,
      tadlisLevel: 2,
      critiques: [{ scholar: '—', opinion: 'مجهول', grade: 0.35 }],
    })
  }
  if (tweak.forceMudallis && !base.mudallis) {
    base.mudallis = true
    base.tadlisLevel = Math.max(1, base.tadlisLevel)
  }
  if (tweak.forceFar && chance(60)) {
    base.city = choice(Object.keys(GEO))
  }
  return base
}

export function buildChain(
  db: readonly NarratorRecord[],
  len: number,
  params: GeneratorParams,
): { chain: NarratorRecord[]; verbs: string[]; isnad: string } {
  const { pAn, pSam, pMud, pCut, pFar } = params
  const SAMAA = ['حدثنا', 'حدثني', 'سمعت'] as const
  const IKHBAR = ['أخبرنا', 'أنبأنا'] as const

  const chain = Array.from({ length: len }, () => {
    const n = randomNarratorFromDB(db, {
      forceUnknown: chance(8),
      forceMudallis: chance(pMud),
      forceFar: chance(pFar),
    })
    if (pCut && chance(pCut)) n.birth = (n.birth || 100) + 200
    return n
  })

  const verbs: string[] = []
  for (let i = 0; i < len - 1; i++) {
    let v: string = 'عن'
    if (chance(pSam)) v = choice(SAMAA)
    else if (chance(40)) v = choice(IKHBAR)
    else if (chance(pAn)) v = 'عن'
    verbs.push(v)
  }

  const parts: string[] = [verbs[0] || 'عن', chain[0]!.name]
  for (let i = 1; i < len; i++) {
    parts.push(verbs[i - 1] || 'عن', chain[i]!.name)
  }
  const isnad = parts.join(' ') + ' قال:'

  return { chain, verbs, isnad }
}

export function randomMatn(chars: number, pNums: number): string {
  if (chars <= 0) return ''
  let s = ''
  while (s.length < chars) {
    s += choice(WORDS) + ' '
    if (chance(pNums)) s += randInt(2, 999) + ' '
  }
  return s.trim()
}

export function addNoise(str: string, pNoise: number): string {
  if (!str) return str
  return str
    .split('')
    .map((ch) => {
      if (ch === ' ' && chance(pNoise / 2)) return '  '
      if (/[اأإآبتثجحخدذرزسشصضطظعغفقكلمنهوي]/.test(ch) && chance(pNoise)) return ch + choice(DIACS)
      return ch
    })
    .join('')
}
