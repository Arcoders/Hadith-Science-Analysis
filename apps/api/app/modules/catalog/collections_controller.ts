import type { HttpContext } from '@adonisjs/core/http'
import Collection from '#models/collection'

/** GET /api/v1/collections — the hadith collections owned by the platform. */
export default class CollectionsController {
  async index({ response }: HttpContext) {
    return response.ok(await Collection.query().orderBy('id'))
  }
}
