import { BaseSeeder } from '@adonisjs/lucid/seeders'
import Collection from '#models/collection'
import Narrator from '#models/narrator'
import { recordToRow } from '#modules/narrators/narrator_repository'
import { NARRATORS_DB } from '@sona/narrator-data'

/**
 * Seeds the read corpus from the shared bundle (plan §8 migration: extracción →
 * importadores). Idempotent: collections upsert by slug; narrators are wiped and
 * re-inserted so re-running reflects the current bundle.
 */
export default class extends BaseSeeder {
  async run() {
    await Collection.updateOrCreateMany('slug', [
      { slug: 'bukhari', nameAr: 'صحيح البخاري', nameEn: 'Sahih al-Bukhari', totalCount: 6638 },
      { slug: 'muslim', nameAr: 'صحيح مسلم', nameEn: 'Sahih Muslim', totalCount: 3033 },
      { slug: 'abu-dawud', nameAr: 'سنن أبي داود', nameEn: 'Sunan Abi Dawud', totalCount: 5274 },
      { slug: 'tirmidhi', nameAr: 'جامع الترمذي', nameEn: 'Jami at-Tirmidhi', totalCount: 3956 },
      { slug: 'nasai', nameAr: 'سنن النسائي', nameEn: 'Sunan an-Nasai', totalCount: 5761 },
      { slug: 'ibnmajah', nameAr: 'سنن ابن ماجه', nameEn: 'Sunan Ibn Majah', totalCount: 4341 },
    ])

    await Narrator.query().delete()
    const rows = NARRATORS_DB.map(recordToRow)
    const chunkSize = 500
    for (let i = 0; i < rows.length; i += chunkSize) {
      await Narrator.createMany(rows.slice(i, i + chunkSize))
    }
  }
}
