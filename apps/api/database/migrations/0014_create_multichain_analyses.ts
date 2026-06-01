import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Persisted متابعات/شواهد analyses (plan §2.1 / §6.1). Like single analyses, a
 * multi-chain verdict pins the reproducibility trio (engine_version +
 * calibration_profile + dataset_version) and stores its `inputs` so
 * /multichain/:id/reproduce can re-derive base/final grade + bonus. Immutable.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('multi_chain_analyses', (table) => {
      table.increments('id')
      table.string('engine_version').notNullable()
      table
        .integer('calibration_profile_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('calibration_profiles')
      table
        .integer('dataset_version_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('dataset_versions')
      table.integer('primary_index').notNullable()
      table.integer('chain_count').notNullable()
      table.string('base_grade').notNullable()
      table.string('final_grade').notNullable()
      table.decimal('corroboration_bonus', 4, 3).notNullable()
      table.boolean('elevated').notNullable()
      table.jsonb('notes').notNullable()
      table.jsonb('inputs').notNullable() // [{ isnad, matn }] — needed to reproduce
      table
        .integer('user_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table.timestamp('created_at').notNullable()
      table.index(['user_id'], 'idx_multichain_user')
    })

    this.schema.createTable('corroboration_links', (table) => {
      table.increments('id')
      table
        .integer('multi_chain_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('multi_chain_analyses')
        .onDelete('CASCADE')
      table.integer('chain_index').notNullable()
      table.string('kind').notNullable() // متابعة | شاهد | غير متعلق
      table.decimal('matn_jaccard', 5, 4).notNullable()
      table.decimal('independence', 5, 4).notNullable()
      table.boolean('counts').notNullable()
      table.timestamp('created_at')
      table.index(['multi_chain_id'], 'idx_corroboration_multichain')
    })
  }

  async down() {
    this.schema.dropTable('corroboration_links')
    this.schema.dropTable('multi_chain_analyses')
  }
}
