/**
 * F10 — tests del cliente hadithApi contra MSW. Entorno node (usa fetch +
 * msw/node). Verifica el fetch, el parseo de la respuesta y splitIsnadMatn.
 */
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { server } from '../../src/test/msw/server'
import { errorHandler } from '../../src/test/msw/handlers'
import {
  fetchHadith,
  fetchRandomHadith,
  guessGrade,
  cleanArabicText,
  COLLECTION_META,
} from '../../src/shared/api/hadithApi'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('hadithApi.fetchHadith', () => {
  it('fetches bukhari/1 and splits إسناد + متن', async () => {
    const h = await fetchHadith('bukhari', 1)
    expect(h.id).toBe('bukhari-1')
    expect(h.collection).toBe('bukhari')
    expect(h.number).toBe(1)
    expect(h.source).toBe('صحيح البخاري')
    expect(h.grade).toBe('متفق عليه')
    expect(h.isnad.length).toBeGreaterThan(0)
    expect(h.matn).toContain('سَمِعْتُ رَسُولَ')
    expect(h.fullArab.length).toBeGreaterThan(0)
  })

  it('throws after retries on a 5xx response', async () => {
    server.use(errorHandler)
    await expect(fetchHadith('bukhari', 2)).rejects.toThrow(/HTTP 500/)
  })

  it('fetchRandomHadith stays within the collection total', async () => {
    const h = await fetchRandomHadith('muslim')
    expect(h.collection).toBe('muslim')
    expect(h.number).toBeGreaterThanOrEqual(1)
    expect(h.number).toBeLessThanOrEqual(COLLECTION_META['muslim']!.total)
  })
})

describe('hadithApi helpers', () => {
  it('cleanArabicText strips HTML and collapses whitespace', () => {
    expect(cleanArabicText('<b>أ</b>   ب\n\nج')).toBe('أ ب ج')
    expect(cleanArabicText(undefined)).toBe('')
  })

  it('guessGrade maps collections to the legacy grades', () => {
    expect(guessGrade('bukhari')).toBe('متفق عليه')
    expect(guessGrade('muslim')).toBe('متفق عليه')
    expect(guessGrade('abu-dawud')).toBe('صحيح')
    expect(guessGrade('nasai')).toBe('صحيح')
    expect(guessGrade('tirmidhi')).toBe('حسن')
  })
})
