import { DateTime } from 'luxon'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { invalidateEngineCache } from '#modules/analysis/analysis_service'

export interface BumpParams {
  entityType: string
  entityId: string
  action: string
  actorId: number | null
  /** Caller's transaction — the corpus bump is atomic with the mutation. */
  trx: TransactionClientContract
}

/**
 * DatasetVersionService (plan §6.1 / DoD Fase 2). Every approved/audited corpus
 * mutation inserts a new global `dataset_versions` row, so a fresh `/analyze`
 * pins the up-to-date corpus state while older analyses keep their original
 * version. Called EXPLICITLY from the editorial use cases, alongside the
 * AuditService, within the same transaction (mirrors ADR-014).
 */
class DatasetVersionService {
  async bump(p: BumpParams): Promise<string> {
    const { trx } = p
    const countRow = await trx.from('dataset_versions').count('* as c').first()
    const seq = Number(countRow?.c ?? 0) // existing rows incl. the seeded v1.0
    const versionLabel = `v1.${seq}`

    await trx.table('dataset_versions').insert({
      version_label: versionLabel,
      snapshot_metadata: JSON.stringify({
        entityType: p.entityType,
        entityId: p.entityId,
        action: p.action,
        actorId: p.actorId,
      }),
      created_at: DateTime.now().toSQL(),
    })

    // The corpus changed → drop the cached engine once the change is durable, so
    // the next analysis reflects it (avoids serving a stale verdict). After-commit
    // (not in-tx) so a concurrent read can't re-cache pre-commit data.
    trx.after('commit', () => invalidateEngineCache())

    return versionLabel
  }
}

export default new DatasetVersionService()
