import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

/** JSONB round-trip: stringify on write, parse-if-needed on read. */
const json = {
  prepare: (v: unknown) => (v === null || v === undefined ? v : JSON.stringify(v)),
  consume: (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v),
}

/**
 * Append-only temporal snapshot of an entity (plan §2.4). Half-open interval
 * [validFrom, validTo); validTo === null marks the current version. The
 * AuditService closes the previous version when inserting a new one, so
 * intervals never overlap (point-in-time reconstruction).
 */
export default class EntityVersion extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare entityType: string

  @column()
  declare entityId: string

  @column()
  declare version: number

  @column(json)
  declare snapshot: unknown

  @column.dateTime()
  declare validFrom: DateTime

  @column.dateTime()
  declare validTo: DateTime | null

  @column()
  declare actorId: number | null
}
