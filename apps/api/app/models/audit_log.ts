import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

/** JSONB round-trip: stringify on write, parse-if-needed on read. */
const json = {
  prepare: (v: unknown) => (v === null || v === undefined ? v : JSON.stringify(v)),
  consume: (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v),
}

/**
 * Append-only audit record (plan §2.4 / §7). Written by AuditService from the
 * use-case layer. Reads are exposed only to `audit.read` holders.
 */
export default class AuditLog extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare actorId: number | null

  @column()
  declare action: string

  @column()
  declare entityType: string

  @column()
  declare entityId: string

  @column(json)
  declare before: unknown | null

  @column(json)
  declare after: unknown | null

  @column()
  declare reason: string | null

  @column()
  declare ip: string | null

  @column()
  declare userAgent: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
