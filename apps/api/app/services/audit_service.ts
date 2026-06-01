import { DateTime } from 'luxon'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export interface AuditRecordParams {
  actorId: number | null
  action: string
  entityType: string
  entityId: string
  before: unknown | null
  after: unknown | null
  reason?: string | null
  ip?: string | null
  userAgent?: string | null
  /** Caller's transaction — the version + log are written atomically with the mutation. */
  trx: TransactionClientContract
}

/**
 * AuditService (plan §2.4 / §7, ADR-014). Called EXPLICITLY from use cases with
 * the actor and the before/after snapshots — never from model hooks (which would
 * have to dig the actor out of async-local context). Within the caller's
 * transaction it (1) appends a new `entity_versions` row, closing the previous
 * open interval so they never overlap, and (2) appends an `audit_logs` row.
 */
class AuditService {
  async record(p: AuditRecordParams): Promise<void> {
    const { trx, entityType, entityId } = p
    const now = DateTime.now()
    const nowSql = now.toSQL()!

    const prev = await trx
      .from('entity_versions')
      .where('entity_type', entityType)
      .where('entity_id', entityId)
      .whereNull('valid_to')
      .orderBy('version', 'desc')
      .first()

    const version = prev ? Number(prev.version) + 1 : 1
    if (prev) {
      await trx.from('entity_versions').where('id', prev.id).update({ valid_to: nowSql })
    }
    await trx.table('entity_versions').insert({
      entity_type: entityType,
      entity_id: entityId,
      version,
      snapshot: JSON.stringify(p.after),
      valid_from: nowSql,
      valid_to: null,
      actor_id: p.actorId,
    })

    await trx.table('audit_logs').insert({
      actor_id: p.actorId,
      action: p.action,
      entity_type: entityType,
      entity_id: entityId,
      before: p.before === null || p.before === undefined ? null : JSON.stringify(p.before),
      after: p.after === null || p.after === undefined ? null : JSON.stringify(p.after),
      reason: p.reason ?? null,
      ip: p.ip ?? null,
      user_agent: p.userAgent ?? null,
      created_at: nowSql,
    })
  }
}

export default new AuditService()
