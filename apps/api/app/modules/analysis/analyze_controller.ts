import type { HttpContext } from '@adonisjs/core/http'
import {
  analyzeRequestSchema,
  analyzeMultiRequestSchema,
  zodIssuesToDetails,
} from '@sona/contracts'
import {
  analyze,
  analyzeMulti,
  persistAnalysis,
  persistMultiChain,
} from '#modules/analysis/analysis_service'

/**
 * POST /api/v1/analyze — runs the isnād/matn analysis server-side via the
 * shared `@sona/engine` (Postgres-backed narrator source). When the request is
 * authenticated, the verdict is **persisted** with its reproducibility trio
 * (§6.1) and the new `analysisId` is returned; anonymous calls are not stored.
 *
 * Validation uses the `@sona/contracts` Zod schema — the single source of truth
 * shared with the OpenAPI doc and the future typed client (ADR-012).
 */
export default class AnalyzeController {
  async handle({ request, response, auth }: HttpContext) {
    const parsed = analyzeRequestSchema.safeParse(request.body())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Solicitud inválida.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const isnad = parsed.data.isnad.trim()
    const matn = (parsed.data.matn ?? '').trim()
    const result = await analyze({ isnad, matn })

    // Optional auth on a public route: persist only for an authenticated user.
    const guard = auth.use('api')
    let analysisId: number | undefined
    if (await guard.check()) {
      const stored = await persistAnalysis(result, guard.user!.id)
      analysisId = stored.id
    }

    return response.ok({ ...result, analysisId })
  }

  /**
   * POST /api/v1/analyze/multi — متابعات/شواهد across several طرق (plan §6.1). The
   * engine elevates a ضعيف to «حسن لغيره» when independent corroborators support
   * it. Stateless (not persisted).
   */
  async multi({ request, response, auth }: HttpContext) {
    const parsed = analyzeMultiRequestSchema.safeParse(request.body())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Solicitud inválida.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const inputs = parsed.data.chains.map((c) => ({
      isnad: c.isnad.trim(),
      matn: (c.matn ?? '').trim(),
    }))
    const result = await analyzeMulti(inputs)

    // Optional auth: persist + return multiChainId only for an authenticated user.
    const guard = auth.use('api')
    let multiChainId: number | undefined
    if (await guard.check()) {
      const stored = await persistMultiChain(result, inputs, guard.user!.id)
      multiChainId = stored.id
    }

    return response.ok({ ...result, multiChainId })
  }
}
