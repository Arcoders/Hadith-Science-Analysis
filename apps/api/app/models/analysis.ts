import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import type { Breakdown, HadithGrade } from '@sona/engine'
import CalibrationProfile from '#models/calibration_profile'
import DatasetVersion from '#models/dataset_version'

/** JSONB round-trip: stringify on write, parse-if-needed on read. */
const json = {
  prepare: (v: unknown) => (v === null || v === undefined ? v : JSON.stringify(v)),
  consume: (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v),
}

/**
 * An immutable persisted verdict (plan §6.1). `engineVersion` +
 * `calibrationProfileId` + `datasetVersionId` are the trio that lets
 * `/analyses/:id/reproduce` re-derive the same `score`/`classify` years later.
 */
export default class Analysis extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare isnadText: string

  @column()
  declare matnText: string

  @column()
  declare engineVersion: string

  @column()
  declare calibrationProfileId: number

  @column()
  declare datasetVersionId: number

  @column()
  declare score: number

  @column()
  declare classify: HadithGrade

  @column(json)
  declare breakdown: Breakdown

  @column()
  declare userId: number | null

  @belongsTo(() => CalibrationProfile)
  declare calibrationProfile: BelongsTo<typeof CalibrationProfile>

  @belongsTo(() => DatasetVersion)
  declare datasetVersion: BelongsTo<typeof DatasetVersion>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
