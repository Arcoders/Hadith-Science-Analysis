import { DateTime } from 'luxon'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { BaseModel, column, manyToMany } from '@adonisjs/lucid/orm'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import db from '@adonisjs/lucid/services/db'
import Role from '#models/role'

const AuthFinder = withAuthFinder(() => hash.use('scrypt'), {
  uids: ['email'],
  passwordColumnName: 'password',
})

/**
 * Platform user (plan §2.1 / §7). `withAuthFinder` provides `verifyCredentials`
 * and auto-hashes the password on save. Authorization is via roles → permissions.
 */
export default class User extends compose(BaseModel, AuthFinder) {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare fullName: string | null

  @column()
  declare email: string

  @column({ serializeAs: null })
  declare password: string

  @column()
  declare isActive: boolean

  @manyToMany(() => Role, {
    pivotTable: 'role_user',
    pivotForeignKey: 'user_id',
    pivotRelatedForeignKey: 'role_id',
  })
  declare roles: ManyToMany<typeof Role>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  static accessTokens = DbAccessTokensProvider.forModel(User)

  /**
   * Flattened set of permission slugs granted through this user's roles.
   * One indexed join query (no N+1) — used by the permission middleware (§7).
   */
  async permissionSlugs(): Promise<Set<string>> {
    const rows = await db
      .from('permissions')
      .join('permission_role', 'permissions.id', 'permission_role.permission_id')
      .join('role_user', 'permission_role.role_id', 'role_user.role_id')
      .where('role_user.user_id', this.id)
      .distinct('permissions.slug')
    return new Set(rows.map((r) => r.slug as string))
  }
}
