import { DateTime } from 'luxon'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import Narrator from '#models/narrator'
import auditService from '#services/audit_service'
import datasetVersionService from '#services/dataset_version_service'

/**
 * Narrator soft-delete lifecycle (plan §2.4 — a rawi is never physically
 * removed). `softDeleteNarrator`/`restoreNarrator` mirror `applyNarratorEdit`:
 * they mutate within the caller's transaction, record the audit + entity_version
 * snapshot, and bump the dataset version. The bump matters here too — toggling a
 * narrator in/out of the corpus changes future analyses, so the engine cache is
 * invalidated (after-commit) and fresh analyses pin the new version (§6.1).
 */

export interface LifecycleOptions {
  actorId: number | null
  reason?: string | null
  ip?: string | null
  userAgent?: string | null
}

async function transition(
  narrator: Narrator,
  deletedAt: DateTime | null,
  action: 'narrator.delete' | 'narrator.restore',
  opts: LifecycleOptions,
  trx: TransactionClientContract
): Promise<void> {
  const before = narrator.serialize()
  narrator.deletedAt = deletedAt
  narrator.useTransaction(trx)
  await narrator.save()
  await auditService.record({
    actorId: opts.actorId,
    action,
    entityType: 'narrator',
    entityId: String(narrator.id),
    before,
    after: narrator.serialize(),
    reason: opts.reason ?? null,
    ip: opts.ip ?? null,
    userAgent: opts.userAgent ?? null,
    trx,
  })
  await datasetVersionService.bump({
    entityType: 'narrator',
    entityId: String(narrator.id),
    action,
    actorId: opts.actorId,
    trx,
  })
}

/** Trash a live narrator: sets `deleted_at`, audits, bumps the corpus version. */
export function softDeleteNarrator(
  narrator: Narrator,
  opts: LifecycleOptions,
  trx: TransactionClientContract
): Promise<void> {
  return transition(narrator, DateTime.now(), 'narrator.delete', opts, trx)
}

/** Bring a trashed narrator back: clears `deleted_at`, audits, bumps the version. */
export function restoreNarrator(
  narrator: Narrator,
  opts: LifecycleOptions,
  trx: TransactionClientContract
): Promise<void> {
  return transition(narrator, null, 'narrator.restore', opts, trx)
}
