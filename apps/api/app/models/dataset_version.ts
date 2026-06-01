import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

/** JSONB round-trip: stringify on write, parse-if-needed on read. */
const json = {
  prepare: (v: unknown) => (v === null || v === undefined ? v : JSON.stringify(v)),
  consume: (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v),
}

/** A global corpus version (plan §2.4/§6.1) — analyses pin the one in effect. */
export default class DatasetVersion extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare versionLabel: string

  @column(json)
  declare snapshotMetadata: Record<string, unknown> | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
