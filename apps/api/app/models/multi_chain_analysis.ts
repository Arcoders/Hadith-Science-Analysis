import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import type { AnalysisInput, HadithGrade } from '@sona/engine'
import CalibrationProfile from '#models/calibration_profile'
import DatasetVersion from '#models/dataset_version'
import CorroborationLink from '#models/corroboration_link'

/** JSONB round-trip: stringify on write, parse-if-needed on read. */
const json = {
  prepare: (v: unknown) => (v === null || v === undefined ? v : JSON.stringify(v)),
  consume: (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v),
}

/**
 * An immutable persisted متابعات/شواهد verdict (plan §6.1). `inputs` (the per-طريق
 * isnad/matn) + the reproducibility trio let /reproduce re-derive the grades.
 */
export default class MultiChainAnalysis extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare engineVersion: string

  @column()
  declare calibrationProfileId: number

  @column()
  declare datasetVersionId: number

  @column()
  declare primaryIndex: number

  @column()
  declare chainCount: number

  @column()
  declare baseGrade: HadithGrade

  @column()
  declare finalGrade: HadithGrade

  @column()
  declare corroborationBonus: number

  @column()
  declare elevated: boolean

  @column(json)
  declare notes: string[]

  @column(json)
  declare inputs: AnalysisInput[]

  @column()
  declare userId: number | null

  @hasMany(() => CorroborationLink, { foreignKey: 'multiChainId' })
  declare corroborationLinks: HasMany<typeof CorroborationLink>

  @belongsTo(() => CalibrationProfile)
  declare calibrationProfile: BelongsTo<typeof CalibrationProfile>

  @belongsTo(() => DatasetVersion)
  declare datasetVersion: BelongsTo<typeof DatasetVersion>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
