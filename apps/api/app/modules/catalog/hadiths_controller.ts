import type { HttpContext } from '@adonisjs/core/http'
import Collection from '#models/collection'
import Hadith from '#models/hadith'

/**
 * GET /api/v1/collections/:slug/hadiths/:number
 *
 * Returns the platform-owned hadith text in the SAME `HadithResult` shape the
 * frontend already consumes from the external API — so migrating the web client
 * is just a base-URL change (ADR-010), with no external dependency.
 */
export default class HadithsController {
  async show({ params, response }: HttpContext) {
    const col = await Collection.findBy('slug', params.slug)
    if (!col) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Collection not found.' },
      })
    }

    const number = Number(params.number)
    const hadith = await Hadith.query()
      .where('collectionId', col.id)
      .where('numberInCollection', number)
      .first()

    if (!hadith) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Hadith not harvested yet.' },
      })
    }

    return response.ok({
      id: `${col.slug}-${hadith.numberInCollection}`,
      collection: col.slug,
      number: hadith.numberInCollection,
      isnad: hadith.isnadText,
      matn: hadith.matnText,
      source: col.nameAr,
      grade: hadith.gradeLabel ?? '',
      fullArab: hadith.fullText,
    })
  }
}
