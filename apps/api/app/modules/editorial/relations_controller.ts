import type { HttpContext } from '@adonisjs/core/http'
import { relationResolveSchema, zodIssuesToDetails } from '@sona/contracts'
import db from '@adonisjs/lucid/services/db'
import NarratorRelation from '#models/narrator_relation'
import auditService from '#services/audit_service'
import datasetVersionService from '#services/dataset_version_service'

/**
 * Editorial review of fuzzy شيخ/تلميذ resolution (plan §3.7). Reviewers see the
 * `suggested` merge candidates and confirm or reject each — never a blind merge.
 * Gated by `proposal.approve`.
 */
export default class RelationsController {
  /** GET /api/v1/relations/suggestions?min_confidence=&page=&limit= */
  async suggestions({ request, response }: HttpContext) {
    const qs = request.qs()
    const page = Math.max(1, Number(qs.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(qs.limit) || 20))
    const minConfidence = Number(qs.min_confidence) || 0

    const query = NarratorRelation.query()
      .where('resolutionStatus', 'suggested')
      .where('confidence', '>=', minConfidence)
      .preload('narrator', (b) => b.select('id', 'name', 'layer'))
      .preload('relatedNarrator', (b) => b.select('id', 'name', 'layer'))
      .orderBy('confidence', 'desc')
      .orderBy('id', 'asc')

    return response.ok(await query.paginate(page, limit))
  }

  /**
   * POST /api/v1/relations/:id/resolve — confirm (accept) or reject a suggestion.
   * Audited; runs in one transaction. accept → resolved (manual); reject →
   * unresolved (candidate cleared).
   */
  async resolve({ params, request, response, auth }: HttpContext) {
    const parsed = relationResolveSchema.safeParse(request.body())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Decisión de revisión inválida.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const relation = await NarratorRelation.find(params.id)
    if (!relation) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Relation not found.', requestId: request.id() },
      })
    }
    if (relation.resolutionStatus !== 'suggested') {
      return response.status(409).send({
        error: {
          code: 'CONFLICT',
          message: `La relación no está pendiente (está «${relation.resolutionStatus}»).`,
          requestId: request.id(),
        },
      })
    }

    const before = relation.serialize()
    const { accept, note } = parsed.data
    if (accept) {
      relation.resolutionStatus = 'resolved'
      relation.resolutionMethod = 'manual'
    } else {
      relation.resolutionStatus = 'unresolved'
      relation.relatedNarratorId = null
      relation.confidence = 0
      relation.resolutionMethod = 'manual'
    }

    const actorId = auth.getUserOrFail().id
    await db.transaction(async (trx) => {
      relation.useTransaction(trx)
      await relation.save()
      await auditService.record({
        actorId,
        action: accept ? 'relation.resolve' : 'relation.reject',
        entityType: 'narrator_relation',
        entityId: String(relation.id),
        before,
        after: relation.serialize(),
        reason: note ?? null,
        ip: request.ip(),
        userAgent: request.header('user-agent') ?? null,
        trx,
      })
      // Resolving an edge changes the شيخ/تلميذ graph → bump the dataset version (§6.1).
      await datasetVersionService.bump({
        entityType: 'narrator_relation',
        entityId: String(relation.id),
        action: accept ? 'relation.resolve' : 'relation.reject',
        actorId,
        trx,
      })
    })

    return response.ok(relation.serialize())
  }
}
