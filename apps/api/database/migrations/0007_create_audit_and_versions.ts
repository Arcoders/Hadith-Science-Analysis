import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Audit + temporal versioning (plan §2.4, ADR-014).
 *
 * - `audit_logs`: append-only record of every mutation (who/what/before/after).
 *   Written by the explicit AuditService from the use case — never via model
 *   hooks. In a hardened deployment the app DB role gets INSERT but not
 *   UPDATE/DELETE here.
 * - `entity_versions`: append-only JSONB snapshot per approved change, with a
 *   half-open [valid_from, valid_to) interval. Inserting a new version closes
 *   the previous one in the same transaction so intervals never overlap,
 *   enabling point-in-time reads ("the rawi as it was at T").
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('audit_logs', (table) => {
      table.increments('id')
      table
        .integer('actor_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table.string('action').notNullable()
      table.string('entity_type').notNullable()
      table.string('entity_id').notNullable()
      table.jsonb('before').nullable()
      table.jsonb('after').nullable()
      table.string('reason', 500).nullable()
      table.string('ip').nullable()
      table.string('user_agent').nullable()
      table.timestamp('created_at').notNullable()
      table.index(['entity_type', 'entity_id'], 'idx_audit_entity')
      table.index(['actor_id'], 'idx_audit_actor')
      table.index(['created_at'], 'idx_audit_created')
    })

    this.schema.createTable('entity_versions', (table) => {
      table.increments('id')
      table.string('entity_type').notNullable()
      table.string('entity_id').notNullable()
      table.integer('version').notNullable()
      table.jsonb('snapshot').notNullable()
      table.timestamp('valid_from').notNullable()
      table.timestamp('valid_to').nullable()
      table
        .integer('actor_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table.unique(['entity_type', 'entity_id', 'version'])
      table.index(['entity_type', 'entity_id'], 'idx_versions_entity')
    })
  }

  async down() {
    this.schema.dropTable('entity_versions')
    this.schema.dropTable('audit_logs')
  }
}
