import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { NarratorEditFields } from '@sona/contracts'
import Narrator from '#models/narrator'
import auditService from '#services/audit_service'
import datasetVersionService from '#services/dataset_version_service'

/**
 * Shared narrator-edit domain logic (plan §3.1), used by BOTH the direct edit
 * (PATCH) and the editorial proposal approval — one implementation, identical
 * rules and audit trail.
 */

/** Domain invariant on the MERGED entity (plan §3.1): a death year can't precede birth. */
export function validateMergedNarrator(
  narrator: Narrator,
  fields: NarratorEditFields
): { path: string; issue: string } | null {
  const birth = fields.birth !== undefined ? fields.birth : narrator.birth
  const death = fields.death !== undefined ? fields.death : narrator.death
  if (birth !== null && death !== null && death < birth) {
    return { path: 'death', issue: 'death must be ≥ birth' }
  }
  return null
}

export interface ApplyEditOptions {
  actorId: number | null
  reason?: string | null
  ip?: string | null
  userAgent?: string | null
}

/**
 * Merges the fields, saves the narrator, and records the audit + entity_version
 * — all within the caller's transaction. Assumes `validateMergedNarrator` has
 * already passed. Returns the audit `before` snapshot for reference.
 */
export async function applyNarratorEdit(
  narrator: Narrator,
  fields: NarratorEditFields,
  opts: ApplyEditOptions,
  trx: TransactionClientContract
): Promise<{ before: Record<string, unknown> }> {
  const before = narrator.serialize()
  narrator.merge(fields)
  narrator.useTransaction(trx)
  await narrator.save()
  await auditService.record({
    actorId: opts.actorId,
    action: 'narrator.update',
    entityType: 'narrator',
    entityId: String(narrator.id),
    before,
    after: narrator.serialize(),
    reason: opts.reason ?? null,
    ip: opts.ip ?? null,
    userAgent: opts.userAgent ?? null,
    trx,
  })
  // The corpus changed → a new dataset version that fresh analyses will pin (§6.1).
  await datasetVersionService.bump({
    entityType: 'narrator',
    entityId: String(narrator.id),
    action: 'narrator.update',
    actorId: opts.actorId,
    trx,
  })
  return { before }
}
