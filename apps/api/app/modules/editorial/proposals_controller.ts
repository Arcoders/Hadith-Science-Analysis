import type { HttpContext } from '@adonisjs/core/http'
import {
  proposalCreateSchema,
  proposalReviewSchema,
  narratorEditFieldsSchema,
  zodIssuesToDetails,
} from '@sona/contracts'
import db from '@adonisjs/lucid/services/db'
import ChangeProposal from '#models/change_proposal'
import Narrator from '#models/narrator'
import NarratorCritique from '#models/narrator_critique'
import NarratorSource from '#models/narrator_source'
import NarratorRelation from '#models/narrator_relation'
import { applyNarratorEdit, validateMergedNarrator } from '#modules/narrators/narrator_editor'
import {
  applySubProposal,
  subKindForEntityType,
  validateSubProposal,
  type SubProposalPayload,
} from '#modules/narrators/narrator_subentity_editor'

/**
 * Editorial workflow (plan §3.6): a contributor proposes an edit; an
 * editor/muḥaqqiq reviews → approve (applies + versions + audits) or reject.
 * Only the `narrator` entity is supported for now; the lifecycle is generic.
 */
export default class ProposalsController {
  /** POST /api/v1/narrators/:id/proposals — propose an edit (proposal.create). */
  async create({ params, request, response, auth }: HttpContext) {
    const parsed = proposalCreateSchema.safeParse(request.body())
    if (!parsed.success) {
      return this.unprocessable(
        response,
        request,
        'Propuesta inválida.',
        zodIssuesToDetails(parsed.error)
      )
    }
    const { payload, reason } = parsed.data
    if (Object.keys(payload).length === 0) {
      return this.unprocessable(response, request, 'La propuesta no contiene cambios.')
    }

    const narrator = await Narrator.find(params.id)
    if (!narrator) {
      return this.notFound(response, request, 'Narrator not found.')
    }

    const invalid = validateMergedNarrator(narrator, payload)
    if (invalid) {
      return this.unprocessable(response, request, 'La propuesta viola una invariante.', [invalid])
    }

    const proposal = await ChangeProposal.create({
      entityType: 'narrator',
      entityId: String(narrator.id),
      payload,
      status: 'in_review',
      authorId: auth.getUserOrFail().id,
      reason: reason ?? null,
    })

    return response.created(proposal.serialize())
  }

  /** GET /api/v1/proposals?status=&entityType=&page=&limit= (proposal.approve). */
  async index({ request, response }: HttpContext) {
    const qs = request.qs()
    const page = Math.max(1, Number(qs.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(qs.limit) || 20))

    const query = ChangeProposal.query().orderBy('id', 'desc')
    if (typeof qs.status === 'string' && qs.status) query.where('status', qs.status)
    if (typeof qs.entityType === 'string' && qs.entityType)
      query.where('entity_type', qs.entityType)

    return response.ok(await query.paginate(page, limit))
  }

  /** GET /api/v1/proposals/:id — proposal + computed before/after diff (proposal.approve). */
  async show({ params, response, request }: HttpContext) {
    const proposal = await ChangeProposal.find(params.id)
    if (!proposal) return this.notFound(response, request, 'Proposal not found.')

    // Scalar narrator edit → field-by-field diff against the current entity.
    if (proposal.entityType === 'narrator') {
      let diff: { field: string; before: unknown; after: unknown }[] = []
      const narrator = await Narrator.find(proposal.entityId)
      if (narrator) {
        const current = narrator.serialize()
        diff = Object.entries(proposal.payload).map(([field, after]) => ({
          field,
          before: current[field],
          after,
        }))
      }
      return response.ok({ ...proposal.serialize(), diff })
    }

    // Sub-collection op → surface the op + the current target row (for update/remove).
    const kind = subKindForEntityType(proposal.entityType)
    if (kind) {
      const payload = proposal.payload as unknown as SubProposalPayload
      let target: unknown = null
      if (payload.targetId !== undefined) {
        const row = await this.findSubRow(kind, payload.targetId)
        target = row ? row.serialize() : null
      }
      return response.ok({ ...proposal.serialize(), subEntity: { kind, op: payload.op, target } })
    }

    return response.ok({ ...proposal.serialize(), diff: [] })
  }

  /** Loads a sub-row by kind for the review diff (read-only). */
  private async findSubRow(
    kind: ReturnType<typeof subKindForEntityType>,
    id: number
  ): Promise<NarratorCritique | NarratorSource | NarratorRelation | null> {
    if (kind === 'critique') return NarratorCritique.find(id)
    if (kind === 'source') return NarratorSource.find(id)
    if (kind === 'relation') return NarratorRelation.find(id)
    return null
  }

  /** POST /api/v1/proposals/:id/approve — apply + version + audit (proposal.approve). */
  async approve({ params, request, response, auth }: HttpContext) {
    const parsed = proposalReviewSchema.safeParse(request.body() ?? {})
    if (!parsed.success) {
      return this.unprocessable(
        response,
        request,
        'Nota de revisión inválida.',
        zodIssuesToDetails(parsed.error)
      )
    }

    const proposal = await ChangeProposal.find(params.id)
    if (!proposal) return this.notFound(response, request, 'Proposal not found.')
    if (proposal.status !== 'in_review') {
      return this.conflict(response, request, `La propuesta ya está «${proposal.status}».`)
    }

    const reviewerId = auth.getUserOrFail().id
    const reviewNote = parsed.data.note ?? null
    const reason = proposal.reason
      ? `[propuesta #${proposal.id}] ${proposal.reason}`
      : `[propuesta #${proposal.id}]`
    const editOpts = {
      actorId: reviewerId,
      reason,
      ip: request.ip(),
      userAgent: request.header('user-agent') ?? null,
    }

    // Scalar narrator edit.
    if (proposal.entityType === 'narrator') {
      const narrator = await Narrator.find(proposal.entityId)
      if (!narrator)
        return this.notFound(response, request, 'El narrador de la propuesta ya no existe.')

      // Re-validate the stored payload shape + the invariant against the CURRENT entity.
      const fields = narratorEditFieldsSchema.parse(proposal.payload)
      const invalid = validateMergedNarrator(narrator, fields)
      if (invalid) {
        return this.unprocessable(
          response,
          request,
          'Aplicar la propuesta violaría una invariante.',
          [invalid]
        )
      }

      await db.transaction(async (trx) => {
        await applyNarratorEdit(narrator, fields, editOpts, trx)
        proposal.status = 'approved'
        proposal.reviewerId = reviewerId
        proposal.reviewNote = reviewNote
        proposal.useTransaction(trx)
        await proposal.save()
      })

      return response.ok({ proposal: proposal.serialize(), narrator: narrator.serialize() })
    }

    // Sub-collection op (critique / source / relation) — same audited workflow.
    const kind = subKindForEntityType(proposal.entityType)
    if (kind) {
      const narrator = await Narrator.find(proposal.entityId)
      if (!narrator)
        return this.notFound(response, request, 'El narrador de la propuesta ya no existe.')

      const payload = proposal.payload as unknown as SubProposalPayload
      // Re-check ownership/existence against the CURRENT state (the row may have changed).
      const invalid = await validateSubProposal(narrator.id, payload)
      if (invalid) {
        return this.unprocessable(response, request, 'Ya no se puede aplicar la propuesta.', [
          invalid,
        ])
      }

      let applied: Awaited<ReturnType<typeof applySubProposal>> | undefined
      await db.transaction(async (trx) => {
        applied = await applySubProposal(narrator.id, payload, editOpts, trx)
        proposal.status = 'approved'
        proposal.reviewerId = reviewerId
        proposal.reviewNote = reviewNote
        proposal.useTransaction(trx)
        await proposal.save()
      })

      return response.ok({ proposal: proposal.serialize(), applied })
    }

    return this.unprocessable(response, request, `Entidad no soportada: ${proposal.entityType}.`)
  }

  /** POST /api/v1/proposals/:id/reject — close without applying (proposal.approve). */
  async reject({ params, request, response, auth }: HttpContext) {
    const parsed = proposalReviewSchema.safeParse(request.body() ?? {})
    if (!parsed.success) {
      return this.unprocessable(
        response,
        request,
        'Nota de revisión inválida.',
        zodIssuesToDetails(parsed.error)
      )
    }

    const proposal = await ChangeProposal.find(params.id)
    if (!proposal) return this.notFound(response, request, 'Proposal not found.')
    if (proposal.status !== 'in_review') {
      return this.conflict(response, request, `La propuesta ya está «${proposal.status}».`)
    }

    proposal.status = 'rejected'
    proposal.reviewerId = auth.getUserOrFail().id
    proposal.reviewNote = parsed.data.note ?? null
    await proposal.save()

    return response.ok(proposal.serialize())
  }

  private unprocessable(
    response: HttpContext['response'],
    request: HttpContext['request'],
    message: string,
    details?: { path: string; issue: string }[]
  ) {
    return response.status(422).send({
      error: { code: 'VALIDATION_ERROR', message, details, requestId: request.id() },
    })
  }

  private notFound(
    response: HttpContext['response'],
    request: HttpContext['request'],
    message: string
  ) {
    return response.status(404).send({
      error: { code: 'NOT_FOUND', message, requestId: request.id() },
    })
  }

  private conflict(
    response: HttpContext['response'],
    request: HttpContext['request'],
    message: string
  ) {
    return response.status(409).send({
      error: { code: 'CONFLICT', message, requestId: request.id() },
    })
  }
}
