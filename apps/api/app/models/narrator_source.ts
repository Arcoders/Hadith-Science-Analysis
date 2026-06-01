import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

/** Academic provenance for a narrator (plan §2.1 / §3.4, normalized from JSONB). */
export default class NarratorSource extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare narratorId: number

  @column()
  declare position: number

  @column()
  declare work: string

  @column()
  declare volume: number | null

  @column()
  declare page: number | null

  @column()
  declare entry: number | null

  @column()
  declare note: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null
}
