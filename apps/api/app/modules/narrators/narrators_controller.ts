import type { HttpContext } from '@adonisjs/core/http'
import { narratorsQuerySchema, zodIssuesToDetails } from '@sona/contracts'
import Narrator from '#models/narrator'
import { normName } from '@sona/engine'

/**
 * Read endpoints for the narrator corpus.
 *   GET /api/v1/narrators?q=&page=&limit=  — paginated search (normalized name)
 *   GET /api/v1/narrators/:id
 *
 * Query params are validated against the `@sona/contracts` Zod schema.
 */
export default class NarratorsController {
  async index({ request, response }: HttpContext) {
    const parsed = narratorsQuerySchema.safeParse(request.qs())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Parámetros de consulta inválidos.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const { q, page = 1, limit = 20 } = parsed.data
    const query = Narrator.query().orderBy('layer').orderBy('name')
    if (q && q.trim().length > 0) {
      query.whereILike('name_norm', `%${normName(q)}%`)
    }

    return response.ok(await query.paginate(page, limit))
  }

  async show({ params, response }: HttpContext) {
    const narrator = await Narrator.find(params.id)
    if (!narrator) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Narrator not found.' },
      })
    }
    return response.ok(narrator)
  }
}
