import type { HttpContext } from '@adonisjs/core/http'
import AuditLog from '#models/audit_log'

/**
 * GET /api/v1/admin/audit?entityType=&entityId=&page=&limit=
 *
 * Read-only audit explorer / recent-activity feed (plan §4). Gated by
 * `audit.read` (route). Append-only data, newest first.
 */
export default class AuditController {
  async index({ request, response }: HttpContext) {
    const qs = request.qs()
    const page = Math.max(1, Number(qs.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(qs.limit) || 20))

    const query = AuditLog.query().orderBy('id', 'desc')
    if (typeof qs.entityType === 'string' && qs.entityType) {
      query.where('entity_type', qs.entityType)
    }
    if (qs.entityId !== undefined && qs.entityId !== '') {
      query.where('entity_id', String(qs.entityId))
    }

    return response.ok(await query.paginate(page, limit))
  }
}
