import type { HttpContext } from '@adonisjs/core/http'
import { analyzeRequestSchema, zodIssuesToDetails } from '@sona/contracts'
import { analyze } from '#modules/analysis/analysis_service'

/**
 * POST /api/v1/analyze — runs the isnād/matn analysis server-side via the
 * shared `@sona/engine` (Postgres-backed narrator source).
 *
 * Validation uses the `@sona/contracts` Zod schema — the single source of truth
 * shared with the OpenAPI doc and the future typed client (ADR-012).
 */
export default class AnalyzeController {
  async handle({ request, response }: HttpContext) {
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
    return response.ok(await analyze({ isnad, matn }))
  }
}
