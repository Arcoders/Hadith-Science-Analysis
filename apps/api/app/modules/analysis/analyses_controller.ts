import type { HttpContext } from '@adonisjs/core/http'
import Analysis from '#models/analysis'
import { reproduceAnalysis } from '#modules/analysis/analysis_service'

/**
 * Persisted analyses + the reproducibility endpoint (plan §6.1). An analysis is
 * immutable; re-running it must yield the same verdict under its pinned trio.
 */
export default class AnalysesController {
  /** GET /api/v1/analyses/:id — the stored verdict + its reproducibility trio. */
  async show({ params, response, request }: HttpContext) {
    const analysis = await Analysis.find(params.id)
    if (!analysis) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Analysis not found.', requestId: request.id() },
      })
    }
    await analysis.load('calibrationProfile')
    await analysis.load('datasetVersion')
    return response.ok(analysis.serialize())
  }

  /**
   * POST /api/v1/analyses/:id/reproduce — re-runs the analysis with its own
   * stored profile and reports whether the verdict reproduces (§6.1).
   */
  async reproduce({ params, response, request }: HttpContext) {
    const analysis = await Analysis.find(params.id)
    if (!analysis) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Analysis not found.', requestId: request.id() },
      })
    }

    const reproduced = await reproduceAnalysis(analysis)
    const matches = reproduced.score === analysis.score && reproduced.classify === analysis.classify
    return response.ok({
      analysisId: analysis.id,
      engineVersion: analysis.engineVersion,
      calibrationProfileId: analysis.calibrationProfileId,
      datasetVersionId: analysis.datasetVersionId,
      stored: { score: analysis.score, classify: analysis.classify },
      reproduced,
      matches,
    })
  }
}
