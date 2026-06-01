import type { HttpContext } from '@adonisjs/core/http'
import DatasetVersion from '#models/dataset_version'

/** Corpus dataset versions (plan §6.1). */
export default class DatasetsController {
  /** GET /api/v1/datasets/current — the dataset version analyses currently pin. */
  async current({ response, request }: HttpContext) {
    const dataset = await DatasetVersion.query().orderBy('id', 'desc').first()
    if (!dataset) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'No dataset version yet.', requestId: request.id() },
      })
    }
    return response.ok(dataset.serialize())
  }
}
