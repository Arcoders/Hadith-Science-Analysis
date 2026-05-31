/**
 * Narrator search over the DB. Port of ui.js:455 (filter by
 * name/city/gradeText includes). Pure and testable; the debounce lives in the
 * component.
 */
import type { NarratorRecord } from '../../engine'

export const MIN_QUERY_LEN = 2
export const SEARCH_LIMIT = 8

export function searchNarrators(
  db: readonly NarratorRecord[],
  query: string,
  limit = SEARCH_LIMIT,
): NarratorRecord[] {
  const q = query.trim()
  if (q.length < MIN_QUERY_LEN) return []
  const hits: NarratorRecord[] = []
  for (const n of db) {
    if (n.name.includes(q) || (n.city || '').includes(q) || (n.gradeText || '').includes(q)) {
      hits.push(n)
      if (hits.length >= limit) break
    }
  }
  return hits
}
