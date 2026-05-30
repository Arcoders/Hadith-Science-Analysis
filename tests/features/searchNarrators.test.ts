/**
 * F9 — tests de searchNarrators (filtro puro sobre la DB). Entorno node.
 */
import { describe, it, expect } from 'vitest'
import {
  searchNarrators,
  MIN_QUERY_LEN,
  SEARCH_LIMIT,
} from '../../src/features/narrators/searchNarrators'
import { NARRATORS_DB } from '../../src/engine'

describe('searchNarrators', () => {
  it('returns [] for queries shorter than the minimum', () => {
    expect(searchNarrators(NARRATORS_DB, '')).toEqual([])
    expect(searchNarrators(NARRATORS_DB, 'م')).toEqual([])
    expect('م'.length).toBeLessThan(MIN_QUERY_LEN)
  })

  it('finds مالك by name', () => {
    const hits = searchNarrators(NARRATORS_DB, 'مالك')
    expect(hits.length).toBeGreaterThan(0)
    expect(
      hits.every(
        (n) =>
          n.name.includes('مالك') ||
          (n.city ?? '').includes('مالك') ||
          (n.gradeText ?? '').includes('مالك'),
      ),
    ).toBe(true)
  })

  it('caps results at SEARCH_LIMIT', () => {
    // "بن" aparece en la mayoría de nombres clásicos → muchos hits
    const hits = searchNarrators(NARRATORS_DB, 'بن')
    expect(hits.length).toBeLessThanOrEqual(SEARCH_LIMIT)
  })

  it('matches by city', () => {
    const hits = searchNarrators(NARRATORS_DB, 'المدينة', 50)
    expect(hits.some((n) => n.city === 'المدينة')).toBe(true)
  })

  it('respects a custom limit', () => {
    const hits = searchNarrators(NARRATORS_DB, 'بن', 3)
    expect(hits.length).toBeLessThanOrEqual(3)
  })
})
