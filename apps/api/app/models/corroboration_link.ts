import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import type { CorroborationKind } from '@sona/engine'

/** A corroborator (متابعة/شاهد) of a persisted multi-chain analysis (plan §2.1). */
export default class CorroborationLink extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare multiChainId: number

  @column()
  declare chainIndex: number

  @column()
  declare kind: CorroborationKind

  @column()
  declare matnJaccard: number

  @column()
  declare independence: number

  @column()
  declare counts: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
