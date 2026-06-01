import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Editorial change proposals (plan §2.1 / §3.6): a contributor proposes an edit
 * to an entity; an editor/muḥaqqiq reviews and approves (applies + versions +
 * audits) or rejects. The `payload` is the proposed field diff (JSONB).
 */
export default class extends BaseSchema {
  protected tableName = 'change_proposals'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('entity_type').notNullable()
      table.string('entity_id').notNullable()
      table.jsonb('payload').notNullable()
      table
        .enum('status', ['draft', 'in_review', 'approved', 'rejected'], {
          useNative: false,
          enumName: 'proposal_status',
        })
        .notNullable()
        .defaultTo('in_review')
      table
        .integer('author_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table
        .integer('reviewer_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table.string('reason', 500).nullable()
      table.string('review_note', 500).nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.index(['status'], 'idx_proposals_status')
      table.index(['entity_type', 'entity_id'], 'idx_proposals_entity')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
