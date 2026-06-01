import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { SubEntityKind } from '@sona/contracts'
import { critiqueDataSchema, sourceDataSchema, relationDataSchema } from '@sona/contracts'
import { normName } from '@sona/engine'
import NarratorCritique from '#models/narrator_critique'
import NarratorSource from '#models/narrator_source'
import NarratorRelation from '#models/narrator_relation'
import auditService from '#services/audit_service'
import datasetVersionService from '#services/dataset_version_service'
import type { ApplyEditOptions } from '#modules/narrators/narrator_editor'

/**
 * Editorial CRUD of a narrator's sub-collections — جرح وتعديل (critiques),
 * academic provenance (sources) and شيخ/تلميذ relations — applied through the
 * SAME proposal→review→approve flow as scalar edits (plan §3.1/§3.6). Each op is
 * applied inside the caller's transaction and recorded by the AuditService
 * (ADR-014), so adds/updates/removes get the same versioned, audited trail.
 */

export type SubOp = 'add' | 'update' | 'remove'

/** The shape stored in `change_proposals.payload` for a sub-entity proposal. */
export interface SubProposalPayload {
  op: SubOp
  kind: SubEntityKind
  /** The sub-row id — required for `update`/`remove`. */
  targetId?: number
  /** The proposed fields — required for `add`, partial for `update`. */
  data?: Record<string, unknown>
}

/** Maps a sub-collection kind to the `entity_type` used in proposals + audit. */
export const SUB_ENTITY_TYPE: Record<SubEntityKind, string> = {
  critique: 'narrator_critique',
  source: 'narrator_source',
  relation: 'narrator_relation',
}

/** Reverse lookup: is this proposal `entity_type` a narrator sub-collection? */
export function subKindForEntityType(entityType: string): SubEntityKind | null {
  const found = (Object.keys(SUB_ENTITY_TYPE) as SubEntityKind[]).find(
    (k) => SUB_ENTITY_TYPE[k] === entityType
  )
  return found ?? null
}

/** Loads the target sub-row (used to check ownership before update/remove). */
async function findTarget(
  kind: SubEntityKind,
  id: number
): Promise<NarratorCritique | NarratorSource | NarratorRelation | null> {
  if (kind === 'critique') return NarratorCritique.find(id)
  if (kind === 'source') return NarratorSource.find(id)
  return NarratorRelation.find(id)
}

/**
 * Coherence check run BOTH at propose time and again at approve time (the row
 * could have changed in between): `add` needs `data`; `update`/`remove` need a
 * `targetId` that exists AND belongs to this narrator (so you can't edit another
 * narrator's sub-row through a different parent). Returns an error detail or null.
 */
export async function validateSubProposal(
  narratorId: number,
  payload: SubProposalPayload
): Promise<{ path: string; issue: string } | null> {
  if (payload.op === 'add') {
    if (!payload.data || Object.keys(payload.data).length === 0) {
      return { path: 'data', issue: 'data is required for an add' }
    }
    return null
  }

  if (payload.targetId === undefined) {
    return { path: 'targetId', issue: 'targetId is required for update/remove' }
  }
  const row = await findTarget(payload.kind, payload.targetId)
  if (!row) return { path: 'targetId', issue: 'el elemento objetivo ya no existe' }
  if (row.narratorId !== narratorId) {
    return { path: 'targetId', issue: 'el elemento no pertenece a este narrador' }
  }
  if (payload.op === 'update' && (!payload.data || Object.keys(payload.data).length === 0)) {
    return { path: 'data', issue: 'la actualización no contiene cambios' }
  }
  return null
}

/** Next ordering position for a narrator's critiques/sources (relations use id). */
async function nextPosition(
  kind: 'critique' | 'source',
  narratorId: number,
  trx: TransactionClientContract
): Promise<number> {
  const Model = kind === 'critique' ? NarratorCritique : NarratorSource
  const row = await Model.query({ client: trx })
    .where('narratorId', narratorId)
    .max('position as max')
    .first()
  const max = row ? Number((row.$extras as { max: number | null }).max ?? -1) : -1
  return max + 1
}

interface ApplyResult {
  entityType: string
  entityId: string
  action: string
  after: unknown
}

/**
 * Applies a sub-entity proposal within `trx` and records the audit. Assumes
 * `validateSubProposal` already passed. Returns the audited entity descriptor.
 */
export async function applySubProposal(
  narratorId: number,
  payload: SubProposalPayload,
  opts: ApplyEditOptions,
  trx: TransactionClientContract
): Promise<ApplyResult> {
  const entityType = SUB_ENTITY_TYPE[payload.kind]
  let action: string
  let entityId: string
  let before: unknown = null
  let after: unknown = null

  if (payload.kind === 'critique') {
    if (payload.op === 'add') {
      const d = critiqueDataSchema.parse(payload.data)
      const row = new NarratorCritique()
      row.narratorId = narratorId
      row.scholar = d.scholar
      row.opinion = d.opinion ?? ''
      row.grade = d.grade ?? null
      row.position = d.position ?? (await nextPosition('critique', narratorId, trx))
      row.useTransaction(trx)
      await row.save()
      action = 'critique.add'
      entityId = String(row.id)
      after = row.serialize()
    } else {
      const row = await NarratorCritique.findOrFail(payload.targetId!, { client: trx })
      before = row.serialize()
      entityId = String(row.id)
      if (payload.op === 'update') {
        const d = critiqueDataSchema.partial().parse(payload.data)
        if (d.scholar !== undefined) row.scholar = d.scholar
        if (d.opinion !== undefined) row.opinion = d.opinion
        if ('grade' in d) row.grade = d.grade ?? null
        if (d.position !== undefined) row.position = d.position
        row.useTransaction(trx)
        await row.save()
        action = 'critique.update'
        after = row.serialize()
      } else {
        row.useTransaction(trx)
        await row.delete()
        action = 'critique.remove'
      }
    }
  } else if (payload.kind === 'source') {
    if (payload.op === 'add') {
      const d = sourceDataSchema.parse(payload.data)
      const row = new NarratorSource()
      row.narratorId = narratorId
      row.work = d.work
      row.volume = d.volume ?? null
      row.page = d.page ?? null
      row.entry = d.entry ?? null
      row.note = d.note ?? null
      row.position = d.position ?? (await nextPosition('source', narratorId, trx))
      row.useTransaction(trx)
      await row.save()
      action = 'source.add'
      entityId = String(row.id)
      after = row.serialize()
    } else {
      const row = await NarratorSource.findOrFail(payload.targetId!, { client: trx })
      before = row.serialize()
      entityId = String(row.id)
      if (payload.op === 'update') {
        const d = sourceDataSchema.partial().parse(payload.data)
        if (d.work !== undefined) row.work = d.work
        if ('volume' in d) row.volume = d.volume ?? null
        if ('page' in d) row.page = d.page ?? null
        if ('entry' in d) row.entry = d.entry ?? null
        if ('note' in d) row.note = d.note ?? null
        if (d.position !== undefined) row.position = d.position
        row.useTransaction(trx)
        await row.save()
        action = 'source.update'
        after = row.serialize()
      } else {
        row.useTransaction(trx)
        await row.delete()
        action = 'source.remove'
      }
    }
  } else {
    // relation
    if (payload.op === 'add') {
      const d = relationDataSchema.parse(payload.data)
      const row = new NarratorRelation()
      row.narratorId = narratorId
      row.direction = d.direction
      row.relatedName = d.relatedName
      row.relatedNameNorm = normName(d.relatedName)
      applyRelationResolution(row, d.relatedNarratorId ?? null)
      row.useTransaction(trx)
      await row.save()
      action = 'relation.add'
      entityId = String(row.id)
      after = row.serialize()
    } else {
      const row = await NarratorRelation.findOrFail(payload.targetId!, { client: trx })
      before = row.serialize()
      entityId = String(row.id)
      if (payload.op === 'update') {
        const d = relationDataSchema.partial().parse(payload.data)
        if (d.direction !== undefined) row.direction = d.direction
        if (d.relatedName !== undefined) {
          row.relatedName = d.relatedName
          row.relatedNameNorm = normName(d.relatedName)
        }
        if ('relatedNarratorId' in d) applyRelationResolution(row, d.relatedNarratorId ?? null)
        row.useTransaction(trx)
        await row.save()
        action = 'relation.update'
        after = row.serialize()
      } else {
        row.useTransaction(trx)
        await row.delete()
        action = 'relation.remove'
      }
    }
  }

  await auditService.record({
    actorId: opts.actorId,
    action,
    entityType,
    entityId,
    before,
    after,
    reason: opts.reason ?? null,
    ip: opts.ip ?? null,
    userAgent: opts.userAgent ?? null,
    trx,
  })
  // A sub-collection change is a corpus change → bump the dataset version (§6.1).
  await datasetVersionService.bump({ entityType, entityId, action, actorId: opts.actorId, trx })

  return { entityType, entityId, action, after }
}

/**
 * Sets the resolution fields for a hand-edited edge: a provided narrator id is a
 * `manual` resolution (confidence 1); a null clears it back to `unresolved` for
 * the resolution queue (§3.7). Never a blind fuzzy merge — the editor decides.
 */
function applyRelationResolution(row: NarratorRelation, relatedNarratorId: number | null): void {
  if (relatedNarratorId) {
    row.relatedNarratorId = relatedNarratorId
    row.resolutionStatus = 'resolved'
    row.resolutionMethod = 'manual'
    row.confidence = 1
  } else {
    row.relatedNarratorId = null
    row.resolutionStatus = 'unresolved'
    row.resolutionMethod = 'manual'
    row.confidence = 0
  }
}
