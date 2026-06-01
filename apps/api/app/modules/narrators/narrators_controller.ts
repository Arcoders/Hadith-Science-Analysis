import type { HttpContext } from '@adonisjs/core/http'
import { narratorsQuerySchema, narratorUpdateSchema, zodIssuesToDetails } from '@sona/contracts'
import db from '@adonisjs/lucid/services/db'
import Narrator from '#models/narrator'
import auditService from '#services/audit_service'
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

  /**
   * PATCH /api/v1/narrators/:id — audited editorial edit of a narrator's
   * academic/biographical scalars. Gated by `narrator.update` (route). The save,
   * the entity_version snapshot and the audit_log are written in ONE transaction
   * (plan §2.4 / §3.6, ADR-014). Zod validates the shape; the domain invariant
   * (death ≥ birth) is checked on the merged entity.
   */
  async update({ params, request, response, auth }: HttpContext) {
    const parsed = narratorUpdateSchema.safeParse(request.body())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos de edición inválidos.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const narrator = await Narrator.find(params.id)
    if (!narrator) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Narrator not found.', requestId: request.id() },
      })
    }

    const { reason, ...fields } = parsed.data
    if (Object.keys(fields).length === 0) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'No hay campos para actualizar.',
          requestId: request.id(),
        },
      })
    }

    const before = narrator.serialize()
    narrator.merge(fields)

    // Domain invariant (plan §3.1): a death year cannot precede a birth year.
    if (narrator.birth !== null && narrator.death !== null && narrator.death < narrator.birth) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'La fecha de fallecimiento no puede ser anterior al nacimiento.',
          details: [{ path: 'death', issue: 'death must be ≥ birth' }],
          requestId: request.id(),
        },
      })
    }

    const actorId = auth.getUserOrFail().id
    await db.transaction(async (trx) => {
      narrator.useTransaction(trx)
      await narrator.save()
      await auditService.record({
        actorId,
        action: 'narrator.update',
        entityType: 'narrator',
        entityId: String(narrator.id),
        before,
        after: narrator.serialize(),
        reason: reason ?? null,
        ip: request.ip(),
        userAgent: request.header('user-agent') ?? null,
        trx,
      })
    })

    return response.ok(narrator.serialize())
  }
}
