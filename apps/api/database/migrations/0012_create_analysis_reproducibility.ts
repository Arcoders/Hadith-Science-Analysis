import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Reproducibility contract (plan §6.1): every analysis pins the trio that makes
 * its verdict reproducible bit-for-bit — `engine_version`, the
 * `calibration_profile` (weights + thresholds) and the `dataset_version` (the
 * corpus state). Analyses are immutable: recomputing inserts a new row.
 */
export default class extends BaseSchema {
  async up() {
    // Global corpus version — bumped as the rawi/hadith data evolves (§2.4).
    this.schema.createTable('dataset_versions', (table) => {
      table.increments('id')
      table.string('version_label').notNullable().unique()
      table.jsonb('snapshot_metadata').nullable()
      table.timestamp('created_at').notNullable()
    })

    // The engine's weights + thresholds, named and versioned (§2.1).
    this.schema.createTable('calibration_profiles', (table) => {
      table.increments('id')
      table.string('name').notNullable().unique()
      table.jsonb('weights').notNullable()
      table.jsonb('thresholds').notNullable()
      table.string('engine_version').notNullable()
      table.boolean('is_default').notNullable().defaultTo(false)
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })

    // A persisted verdict; the trio of FKs + engine_version freezes its inputs.
    this.schema.createTable('analyses', (table) => {
      table.increments('id')
      table.text('isnad_text').notNullable()
      table.text('matn_text').notNullable().defaultTo('')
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
      table.integer('score').notNullable()
      table.string('classify').notNullable()
      table.jsonb('breakdown').notNullable()
      table
        .integer('user_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table.timestamp('created_at').notNullable()
      table.index(['user_id'], 'idx_analyses_user')
      table.index(['created_at'], 'idx_analyses_created')
    })
  }

  async down() {
    this.schema.dropTable('analyses')
    this.schema.dropTable('calibration_profiles')
    this.schema.dropTable('dataset_versions')
  }
}
