import type { HttpContext } from '@adonisjs/core/http'
import MultiChainAnalysis from '#models/multi_chain_analysis'
import { reproduceMultiChain } from '#modules/analysis/analysis_service'

/**
 * Persisted multi-chain (متابعات/شواهد) analyses + their reproducibility endpoint
 * (plan §6.1). Immutable; re-running must yield the same base/final grade.
 */
export default class MultiChainController {
  /** GET /api/v1/multichain/:id — the stored verdict + corroborators + trio. */
  async show({ params, response, request }: HttpContext) {
    const mc = await MultiChainAnalysis.find(params.id)
    if (!mc) {
      return response.status(404).send({
        error: {
          code: 'NOT_FOUND',
          message: 'Multi-chain analysis not found.',
          requestId: request.id(),
        },
      })
    }
    await mc.load('corroborationLinks')
    await mc.load('calibrationProfile')
    await mc.load('datasetVersion')
    return response.ok(mc.serialize())
  }

  /** POST /api/v1/multichain/:id/reproduce — re-derives base/final grade + bonus. */
  async reproduce({ params, response, request }: HttpContext) {
    const mc = await MultiChainAnalysis.find(params.id)
    if (!mc) {
      return response.status(404).send({
        error: {
          code: 'NOT_FOUND',
          message: 'Multi-chain analysis not found.',
          requestId: request.id(),
        },
      })
    }

    const reproduced = await reproduceMultiChain(mc)
    const matches =
      reproduced.baseGrade === mc.baseGrade &&
      reproduced.finalGrade === mc.finalGrade &&
      Number(reproduced.corroborationBonus) === Number(mc.corroborationBonus)
    return response.ok({
      multiChainId: mc.id,
      engineVersion: mc.engineVersion,
      stored: {
        baseGrade: mc.baseGrade,
        finalGrade: mc.finalGrade,
        corroborationBonus: Number(mc.corroborationBonus),
      },
      reproduced,
      matches,
    })
  }
}
