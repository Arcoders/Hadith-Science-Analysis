import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

export default class Hadith extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare collectionId: number

  @column()
  declare numberInCollection: number

  @column()
  declare isnadText: string

  @column()
  declare matnText: string

  @column()
  declare fullText: string

  @column()
  declare gradeLabel: string | null

  // App-normalized text for FTS (engine normText, ADR-013); search_vector is a
  // generated tsvector over these columns.
  @column()
  declare matnNorm: string | null

  @column()
  declare isnadNorm: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
