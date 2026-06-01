import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { splitIsnadMatn } from '@sona/engine'
import Collection from '#models/collection'
import Hadith from '#models/hadith'

const HADITH_API_BASE = 'https://api.hadith.gading.dev'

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

interface RawHadith {
  data?: { contents?: { arab?: string }; arab?: string }
  contents?: { arab?: string }
}

async function fetchArab(slug: string, number: number, retries = 2): Promise<string> {
  const url = `${HADITH_API_BASE}/books/${slug}/${number}`
  let lastErr: unknown
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' } })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const data = (await r.json()) as RawHadith
      return cleanArabicText(
        data?.data?.contents?.arab || data?.data?.arab || data?.contents?.arab || ''
      )
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('fetch failed')
}

/**
 * Harvests hadith text from the external API into Postgres (plan §8 migration:
 * extracción → normalización via splitIsnadMatn → importadores). This is the
 * tool that lets the platform OWN the corpus and drop the external dependency.
 *
 *   node ace hadith:harvest --collection=bukhari --from=1 --to=50
 */
export default class HadithHarvest extends BaseCommand {
  static commandName = 'hadith:harvest'
  static description = 'Harvest hadith text from the external API into Postgres'
  static options: CommandOptions = { startApp: true }

  @flags.string({ description: 'Collection slug (e.g. bukhari)' })
  declare collection: string

  @flags.number({ description: 'First number (inclusive)' })
  declare from: number

  @flags.number({ description: 'Last number (inclusive)' })
  declare to: number

  async run() {
    const slug = this.collection ?? 'bukhari'
    const from = this.from ?? 1
    const to = this.to ?? from

    const col = await Collection.findBy('slug', slug)
    if (!col) {
      this.logger.error(`Unknown collection "${slug}". Run the seeder first.`)
      return
    }

    let ok = 0
    let failed = 0
    for (let n = from; n <= to; n++) {
      try {
        const arab = await fetchArab(slug, n)
        const { isnad, matn } = splitIsnadMatn(arab)
        await Hadith.updateOrCreate(
          { collectionId: col.id, numberInCollection: n },
          { isnadText: isnad, matnText: matn, fullText: arab, gradeLabel: guessGrade(slug) }
        )
        ok++
      } catch (e) {
        failed++
        this.logger.warning(`#${n} failed: ${e instanceof Error ? e.message : String(e)}`)
      }
    }
    this.logger.info(`Harvested ${slug} ${from}..${to} → ok=${ok} failed=${failed}`)
  }
}
