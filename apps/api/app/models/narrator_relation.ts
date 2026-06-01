import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Narrator from '#models/narrator'

/**
 * A directed شيخ/تلميذ edge (plan §2.1 / §3.3). `direction='teacher'` means the
 * related narrator is a شيخ of `narrator_id`; `'student'` means a تلميذ. The
 * related name is resolved to a real narrator where possible; unresolved edges
 * (noisy OCR names) keep `related_narrator_id = null` for the editorial queue.
 */
export default class NarratorRelation extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare narratorId: number

  @column()
  declare direction: 'teacher' | 'student'

  @column()
  declare relatedName: string

  @column()
  declare relatedNameNorm: string

  @column()
  declare relatedNarratorId: number | null

  @column()
  declare confidence: number

  @column()
  declare resolutionStatus: 'resolved' | 'unresolved' | 'suggested'

  @column()
  declare resolutionMethod: 'exact' | 'fuzzy' | 'manual' | null

  @belongsTo(() => Narrator, { foreignKey: 'narratorId' })
  declare narrator: BelongsTo<typeof Narrator>

  @belongsTo(() => Narrator, { foreignKey: 'relatedNarratorId' })
  declare relatedNarrator: BelongsTo<typeof Narrator>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null
}
