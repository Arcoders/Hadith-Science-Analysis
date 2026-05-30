/**
 * Matcher de narradores. Port literal de narrators.js:1387-1493.
 * 7 etapas + fallback. Threshold 0.52 calibrado. NO retunear sin parity.
 */
import type { NarratorRecord } from '../types'
import { ALIASES } from './aliases'
import { stripTashkeel, unifyArabicLetters, normName } from './normalize'
import { jaroWinkler } from './jaroWinkler'

export function mkUnknown(name: string | null | undefined): NarratorRecord {
  return {
    name: name || 'مجهول',
    layer: 0,
    birth: null,
    death: null,
    city: null,
    mudallis: false,
    tadlisLevel: 0,
    ikhtilat: null,
    gradeText: 'غير معروف في القاعدة',
    gradeValue: 0.35,
    critiques: [{ scholar: '—', opinion: 'لم يُعثر عليه', grade: 0.35 }],
    teachers: [],
    students: [],
    __unknown: true,
  }
}

export function bestNarratorMatch(
  name: string | null | undefined,
  db: readonly NarratorRecord[],
): NarratorRecord {
  if (!name || !name.trim()) return mkUnknown(name)

  // Etapa 0a (F4+): per-narrator aliases — match exacto tras normName.
  // Forward-compatible: el original DB no tiene `aliases`, así que es no-op
  // para parity. Solo entradas hand-curated en db-extras lo aprovechan.
  const inputNorm = normName(name)
  if (inputNorm) {
    for (const n of db) {
      if (!n.aliases?.length) continue
      for (const a of n.aliases) {
        if (normName(a) === inputNorm) return n
      }
    }
  }

  // Etapa 0b: resolución de alias global por igualdad tras stripTashkeel + unify
  const strippedTashkeel = stripTashkeel(name.trim())
  const aliasResolved = Object.keys(ALIASES).find(
    (k) => unifyArabicLetters(stripTashkeel(k)) === unifyArabicLetters(strippedTashkeel),
  )
  const lookupName = aliasResolved !== undefined ? (ALIASES[aliasResolved] ?? name) : name

  const target = normName(lookupName)
  if (!target) return mkUnknown(name)

  const targetWords = target.split(' ').filter(Boolean)

  let best: NarratorRecord | null = null
  let bestScore = -1

  for (const n of db) {
    const cand = normName(n.name)
    const candWords = cand.split(' ').filter(Boolean)
    let score: number

    if (cand === target) {
      score = 1.0
    } else if (cand.startsWith(target) || target.startsWith(cand)) {
      const shorter = Math.min(target.length, cand.length)
      const longer = Math.max(target.length, cand.length)
      score = 0.9 * (shorter / longer) + 0.05
    } else {
      const jw = jaroWinkler(target, cand)

      const tSet = new Set(targetWords)
      const cSet = new Set(candWords)
      const inter = [...tSet].filter((x) => cSet.has(x)).length
      const uni = new Set([...tSet, ...cSet]).size || 1
      const jacc = inter / uni

      let maxWordJW = 0
      for (const tw of targetWords) {
        if (tw.length < 2) continue
        for (const cw of candWords) {
          if (cw.length < 2) continue
          const wjw = jaroWinkler(tw, cw)
          if (wjw > maxWordJW) maxWordJW = wjw
        }
      }

      const tw0 = targetWords[0]
      const cw0 = candWords[0]
      const firstWordBonus = tw0 && cw0 && jaroWinkler(tw0, cw0) > 0.9 ? 0.08 : 0

      const lastTW = targetWords[targetWords.length - 1]
      const lastCW = candWords[candWords.length - 1]
      const lastWordBonus =
        lastTW && lastCW && lastTW.length > 2 && jaroWinkler(lastTW, lastCW) > 0.88 ? 0.06 : 0

      score = jw * 0.4 + jacc * 0.35 + maxWordJW * 0.15 + firstWordBonus + lastWordBonus
    }

    if (score > bestScore) {
      bestScore = score
      best = n
    }
  }

  if (bestScore >= 0.52 && best) return best

  // Fallback: ≥2 long words (>4 chars) que aparezcan en algún candidato
  if (targetWords.length >= 2) {
    const longWords = targetWords.filter((w) => w.length >= 4)
    if (longWords.length >= 2) {
      for (const n of db) {
        const cand = normName(n.name)
        const matched = longWords.filter((w) => cand.includes(w)).length
        if (matched >= 2) return n
      }
    }
    const lw0 = longWords[0]
    if (lw0 && lw0.length >= 4) {
      for (const n of db) {
        const cand = normName(n.name)
        if (cand.includes(lw0)) {
          const lw1 = longWords[1]
          if (lw1 && cand.includes(lw1)) return n
        }
      }
    }
  }

  return mkUnknown(name)
}
