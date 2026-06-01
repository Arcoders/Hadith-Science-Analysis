import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

/** جرح وتعديل — a scholar's verdict on a narrator (plan §2.1, normalized from JSONB). */
export default class NarratorCritique extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare narratorId: number

  @column()
  declare position: number

  @column()
  declare scholar: string

  @column()
  declare opinion: string

  @column()
  declare grade: number | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null
}
