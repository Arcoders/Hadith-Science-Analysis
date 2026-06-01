import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import type { Weights, ClassifyThresholds } from '@sona/engine'

/** JSONB round-trip: stringify on write, parse-if-needed on read. */
const json = {
  prepare: (v: unknown) => (v === null || v === undefined ? v : JSON.stringify(v)),
  consume: (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v),
}

/** Named engine weights + thresholds (plan §2.1) — an analysis references one. */
export default class CalibrationProfile extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column(json)
  declare weights: Weights

  @column(json)
  declare thresholds: ClassifyThresholds

  @column()
  declare engineVersion: string

  @column()
  declare isDefault: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null
}
