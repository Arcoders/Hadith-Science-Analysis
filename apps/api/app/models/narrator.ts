import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import type { Critique, NarratorSource, TeachingPeriod } from '@sona/engine'

/** JSONB round-trip: stringify on write, parse-if-needed on read. */
const json = {
  prepare: (v: unknown) => (v === null || v === undefined ? v : JSON.stringify(v)),
  consume: (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v),
}

export default class Narrator extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare nameNorm: string

  @column()
  declare layer: number

  @column()
  declare narratorType: string | null

  @column()
  declare birth: number | null

  @column()
  declare death: number | null

  @column()
  declare city: string | null

  @column()
  declare mudallis: boolean

  @column()
  declare tadlisLevel: number

  @column()
  declare ikhtilat: number | null

  @column()
  declare gradeText: string

  @column()
  declare gradeValue: number

  @column()
  declare isUnknown: boolean

  @column(json)
  declare aliases: string[] | null

  @column(json)
  declare rihla: string[] | null

  @column(json)
  declare teachingPeriods: TeachingPeriod[] | null

  @column(json)
  declare contemporaries: string[] | null

  @column(json)
  declare critiques: Critique[] | null

  @column(json)
  declare teachers: string[] | null

  @column(json)
  declare students: string[] | null

  @column(json)
  declare sources: NarratorSource[] | null

  /**
   * Soft delete (plan §2.4: never a physical DELETE of a rawi). `null` = live;
   * a timestamp = trashed. Read queries filter `whereNull('deletedAt')` and the
   * engine corpus excludes trashed rows, so a deleted narrator stops affecting
   * analyses — but the row (and its academic history) survives and is restorable.
   */
  @column.dateTime()
  declare deletedAt: DateTime | null

  get isDeleted(): boolean {
    return this.deletedAt !== null
  }

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
