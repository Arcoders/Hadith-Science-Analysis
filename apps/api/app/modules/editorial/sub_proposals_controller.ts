import type { HttpContext } from '@adonisjs/core/http'
import { z } from 'zod'
import {
  critiqueProposalSchema,
  sourceProposalSchema,
  relationProposalSchema,
  zodIssuesToDetails,
  type SubEntityKind,
} from '@sona/contracts'
import ChangeProposal from '#models/change_proposal'
import Narrator from '#models/narrator'
import {
  SUB_ENTITY_TYPE,
  validateSubProposal,
  type SubProposalPayload,
} from '#modules/narrators/narrator_subentity_editor'

/**
 * Editorial CRUD of a narrator's sub-collections (plan §3.1/§3.6): a contributor
 * proposes an add/update/remove of a critique, source or relation; an editor
 * approves it through the generic /proposals endpoints. Gated by `proposal.create`.
 * The proposal targets the PARENT narrator (entity_id); the op + target live in
 * the JSONB payload so the existing review/approve machinery handles it uniformly.
 */
export default class SubProposalsController {
  /** POST /api/v1/narrators/:id/critiques/proposals */
  critiques(ctx: HttpContext) {
    return this.propose(ctx, 'critique', critiqueProposalSchema)
  }

  /** POST /api/v1/narrators/:id/sources/proposals */
  sources(ctx: HttpContext) {
    return this.propose(ctx, 'source', sourceProposalSchema)
  }

  /** POST /api/v1/narrators/:id/relations/proposals */
  relations(ctx: HttpContext) {
    return this.propose(ctx, 'relation', relationProposalSchema)
  }

  private async propose(
    { params, request, response, auth }: HttpContext,
    kind: SubEntityKind,
    schema: z.ZodType
  ) {
    const parsed = schema.safeParse(request.body())
    if (!parsed.success) {
      return this.unprocessable(
        response,
        request,
        'Propuesta inválida.',
        zodIssuesToDetails(parsed.error)
      )
    }

    const narrator = await Narrator.find(params.id)
    if (!narrator) {
      return this.notFound(response, request, 'Narrator not found.')
    }

    // The discriminated union guarantees the op-specific fields; normalize to the
    // stored payload shape, tagging the kind for the approve-time dispatcher.
    const body = parsed.data as {
      op: 'add' | 'update' | 'remove'
      targetId?: number
      data?: Record<string, unknown>
      reason?: string
    }
    const payload: SubProposalPayload = {
      op: body.op,
      kind,
      targetId: body.targetId,
      data: body.data,
    }

    const invalid = await validateSubProposal(narrator.id, payload)
    if (invalid) {
      return this.unprocessable(response, request, 'La propuesta no es válida.', [invalid])
    }

    const proposal = await ChangeProposal.create({
      entityType: SUB_ENTITY_TYPE[kind],
      entityId: String(narrator.id),
      payload: payload as unknown as Record<string, unknown>,
      status: 'in_review',
      authorId: auth.getUserOrFail().id,
      reason: body.reason ?? null,
    })

    return response.created(proposal.serialize())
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
}
