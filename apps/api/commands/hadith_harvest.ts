import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { splitIsnadMatn, normText } from '@sona/engine'
import Collection from '#models/collection'
import Hadith from '#models/hadith'

const HADITH_API_BASE = 'https://api.hadith.gading.dev'
const CHUNK = 300 // max hadiths the external API returns per `?range=` request
const THROTTLE_MS = 250 // polite delay between range requests

/**
 * Our internal collection slugs → the external API's book slugs (they differ for
 * a few). We keep our own slugs in the DB (the web client uses them); only the
 * outbound fetch is remapped.
 */
const EXTERNAL_SLUG: Record<string, string> = {
  'abu-dawud': 'abu-daud',
  'tirmidhi': 'tirmidzi',
  'ibnmajah': 'ibnu-majah',
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function cleanArabicText(t: string | undefined): string {
  return (t || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function guessGrade(slug: string): string {
  if (slug === 'bukhari' || slug === 'muslim') return 'متفق عليه'
  if (slug === 'abu-dawud' || slug === 'nasai') return 'صحيح'
  return 'حسن'
}

interface RangeResponse {
  data?: { available?: number; hadiths?: { number: number; arab: string }[] }
}

/** Fetches a range of hadiths in ONE request (linear-backoff retries). */
async function fetchRange(
  slug: string,
  from: number,
  to: number,
  retries = 3
): Promise<{ available: number; hadiths: { number: number; arab: string }[] }> {
  const apiSlug = EXTERNAL_SLUG[slug] ?? slug
  const url = `${HADITH_API_BASE}/books/${apiSlug}?range=${from}-${to}`
  let lastErr: unknown
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' } })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const j = (await r.json()) as RangeResponse
      return { available: j.data?.available ?? to, hadiths: j.data?.hadiths ?? [] }
    } catch (e) {
      lastErr = e
      if (i < retries) await sleep(600 * (i + 1))
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('fetch failed')
}

/**
 * Harvests hadith text from the external API into Postgres using range requests
 * (~300 hadiths/call), so the full 6-collection corpus is ~97 polite calls
 * rather than ~29k (plan §8: extracción → normalización via splitIsnadMatn →
 * importadores). Idempotent (upsert by (collection, number)) → re-running
 * resumes/refreshes without duplicates. This is the tool that lets the platform
 * OWN the corpus and drop the external dependency.
 *
 *   node ace hadith:harvest                              # all collections, full
 *   node ace hadith:harvest --collection=bukhari         # one collection, full
 *   node ace hadith:harvest --collection=bukhari --from=1 --to=50
 */
export default class HadithHarvest extends BaseCommand {
  static commandName = 'hadith:harvest'
  static description = 'Harvest hadith text from the external API into Postgres (range-based)'
  static options: CommandOptions = { startApp: true }

  @flags.string({ description: 'Collection slug (omit to harvest all collections)' })
  declare collection?: string

  @flags.number({ description: 'First number (inclusive, default 1)' })
  declare from?: number

  @flags.number({ description: 'Last number (inclusive, default = collection total)' })
  declare to?: number

  async run() {
    let slugs: string[]
    if (this.collection) {
      slugs = [this.collection]
    } else {
      const all = await Collection.query().orderBy('id', 'asc')
      slugs = all.map((c) => c.slug)
    }

    let grandOk = 0
    for (const slug of slugs) {
      grandOk += await this.harvestCollection(slug)
    }
    if (slugs.length > 1) {
      this.logger.info(`Done. Total harvested across ${slugs.length} collections: ok=${grandOk}`)
    }
  }

  private async harvestCollection(slug: string): Promise<number> {
    const col = await Collection.findBy('slug', slug)
    if (!col) {
      this.logger.error(`Unknown collection "${slug}". Run the seeder first.`)
      return 0
    }

    const from = this.from ?? 1
    let to = this.to ?? col.totalCount // upper bound; refined by the API's `available`
    let ok = 0
    let empty = 0
    let failed = 0

    for (let start = from; start <= to; start += CHUNK) {
      const end = Math.min(start + CHUNK - 1, to)
      try {
        const { available, hadiths } = await fetchRange(slug, start, end)
        if (this.to === undefined && available > 0) to = available // clamp to real total

        const rows = []
        for (const h of hadiths) {
          const arab = cleanArabicText(h.arab)
          if (!arab) {
            empty++
            continue
          }
          const { isnad, matn } = splitIsnadMatn(arab)
          rows.push({
            collectionId: col.id,
            numberInCollection: h.number,
            isnadText: isnad,
            matnText: matn,
            fullText: arab,
            gradeLabel: guessGrade(slug),
            matnNorm: normText(matn),
            isnadNorm: normText(isnad),
          })
        }
        if (rows.length > 0) {
          await Hadith.updateOrCreateMany(['collectionId', 'numberInCollection'], rows)
          ok += rows.length
        }
        this.logger.info(`${slug} ${start}-${end}: +${rows.length} (ok=${ok} empty=${empty})`)
      } catch (e) {
        failed += end - start + 1
        this.logger.warning(`${slug} ${start}-${end} failed: ${e instanceof Error ? e.message : e}`)
      }
      await sleep(THROTTLE_MS)
    }

    this.logger.info(`Harvested ${slug}: ok=${ok} empty=${empty} failed=${failed} (up to ${to})`)
    return ok
  }
}
