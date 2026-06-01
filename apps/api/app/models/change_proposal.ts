import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

/** JSONB round-trip: stringify on write, parse-if-needed on read. */
const json = {
  prepare: (v: unknown) => (v === null || v === undefined ? v : JSON.stringify(v)),
  consume: (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v),
}

export type ProposalStatus = 'draft' | 'in_review' | 'approved' | 'rejected'

/**
 * An editorial change proposal (plan §3.6): proposed field diff (`payload`)
 * against an entity, moving draft → in_review → approved | rejected.
 */
export default class ChangeProposal extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare entityType: string

  @column()
  declare entityId: string

  @column(json)
  declare payload: Record<string, unknown>

  @column()
  declare status: ProposalStatus

  @column()
  declare authorId: number | null

  @column()
  declare reviewerId: number | null

  @column()
  declare reason: string | null

  @column()
  declare reviewNote: string | null

  @belongsTo(() => User, { foreignKey: 'authorId' })
  declare author: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'reviewerId' })
  declare reviewer: BelongsTo<typeof User>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null
}
