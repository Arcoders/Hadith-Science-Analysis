/**
 * Cliente del API público de hadith (api.hadith.gading.dev). Port de
 * c:/SONA/js/api.js. El cache interno del original (`_cache`) se elimina — lo
 * gestiona TanStack Query (staleTime infinito). `splitIsnadMatn` se importa del
 * engine (es dominio).
 */
import { HADITH_API_BASE, splitIsnadMatn } from '../../engine'

export interface CollectionMeta {
  ar: string
  slug: string
  total: number
}

export const COLLECTION_META: Readonly<Record<string, CollectionMeta>> = {
  bukhari: { ar: 'صحيح البخاري', slug: 'bukhari', total: 6638 },
  muslim: { ar: 'صحيح مسلم', slug: 'muslim', total: 3033 },
  'abu-dawud': { ar: 'سنن أبي داود', slug: 'abu-dawud', total: 5274 },
  tirmidhi: { ar: 'جامع الترمذي', slug: 'tirmidhi', total: 3956 },
  nasai: { ar: 'سنن النسائي', slug: 'nasai', total: 5761 },
  ibnmajah: { ar: 'سنن ابن ماجه', slug: 'ibnmajah', total: 4341 },
}

export interface HadithResult {
  id: string
  collection: string
  number: number
  isnad: string
  matn: string
  source: string
  grade: string
  fullArab: string
}

/** Respuesta cruda del API — solo los campos que consumimos. */
interface RawHadithResponse {
  data?: {
    contents?: { arab?: string; number?: number }
    arab?: string
  }
  contents?: { arab?: string }
}

/** fetch con reintentos (backoff lineal 600ms × intento). Port de api.js:28. */
async function fetchJson(url: string, retries = 2): Promise<RawHadithResponse> {
  let lastErr: unknown
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return (await r.json()) as RawHadithResponse
    } catch (e) {
      lastErr = e
      if (i === retries) break
      await new Promise((res) => setTimeout(res, 600 * (i + 1)))
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('fetch failed')
}

export function cleanArabicText(t: string | undefined): string {
  return (t || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function guessGrade(collection: string): string {
  if (collection === 'bukhari' || collection === 'muslim') return 'متفق عليه'
  if (collection === 'abu-dawud' || collection === 'nasai') return 'صحيح'
  return 'حسن'
}

/** Lista de colecciones disponibles. */
export function listCollections(): CollectionMeta[] {
  return Object.values(COLLECTION_META)
}

/** Trae un hadith por colección + número. Port de api.js:50. */
export async function fetchHadith(collection: string, number: number): Promise<HadithResult> {
  const url = `${HADITH_API_BASE}/books/${collection}/${number}`
  const data = await fetchJson(url)
  const arab = cleanArabicText(
    data?.data?.contents?.arab || data?.data?.arab || data?.contents?.arab || '',
  )
  const { isnad, matn } = splitIsnadMatn(arab)
  return {
    id: `${collection}-${number}`,
    collection,
    number,
    isnad,
    matn,
    source: COLLECTION_META[collection]?.ar || collection,
    grade: guessGrade(collection),
    fullArab: arab,
  }
}

/** Trae un hadith aleatorio de una colección. Port de api.js:84. */
export async function fetchRandomHadith(collection: string): Promise<HadithResult> {
  const meta = COLLECTION_META[collection] || COLLECTION_META['bukhari']!
  const num = Math.floor(Math.random() * meta.total) + 1
  return fetchHadith(meta.slug, num)
}
