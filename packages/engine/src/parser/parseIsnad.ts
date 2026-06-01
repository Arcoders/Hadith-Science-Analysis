/**
 * Parser for the textual isnad → links {student, teacher, verb}.
 * Literal port of engine.js:149-175.
 */
import type { ParsedIsnad } from '../types'
import { stripTashkeel, normalizeSpaces } from '../matching/normalize'
import { VERB_REGEX } from '../scoring/verb'

export function parseIsnad(raw: string | null | undefined): ParsedIsnad {
  const s = normalizeSpaces(stripTashkeel(raw))
  const head = s.split(/(?:قال[:،]\s*$|—)/)[0] || s
  const parts = head.split(VERB_REGEX).filter((x) => x && x.trim())

  const chain: { verb: string; name: string }[] = []
  for (let i = 0; i < parts.length - 1; i += 2) {
    const verb = (parts[i] ?? '').trim()
    const name = (parts[i + 1] ?? '').trim().replace(/^(قال[:،]?\s*)/, '')
    if (name) chain.push({ verb, name })
  }
  if (parts.length % 2 === 1 && parts[parts.length - 1]) {
    chain.push({ verb: 'عن', name: (parts[parts.length - 1] ?? '').trim() })
  }

  const links = []
  for (let i = 0; i < chain.length - 1; i++) {
    const cur = chain[i]!
    const next = chain[i + 1]!
    links.push({
      student: cur.name,
      teacher: next.name,
      verb: cur.verb || 'عن',
    })
  }
  return { namesOrdered: chain.map((c) => c.name), links, isnadText: head }
}
