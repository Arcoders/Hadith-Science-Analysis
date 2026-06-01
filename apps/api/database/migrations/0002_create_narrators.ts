import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'narrators'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('name').notNullable()
      // Normalized (engine normName) for fuzzy/FTS search — plan §2.5 / ADR-013.
      table.string('name_norm').notNullable().index()
      table.integer('layer').notNullable()
      table.string('narrator_type').nullable()
      table.integer('birth').nullable()
      table.integer('death').nullable()
      table.string('city').nullable()
      table.boolean('mudallis').notNullable().defaultTo(false)
      table.integer('tadlis_level').notNullable().defaultTo(0)
      table.integer('ikhtilat').nullable()
      table.string('grade_text').notNullable().defaultTo('')
      table.float('grade_value').notNullable().defaultTo(0)
      table.boolean('is_unknown').notNullable().defaultTo(false)
      // Faithful first-cut persistence of the nested NarratorRecord bits as JSONB.
      // Normalization to critiques/sources/relations tables is a later refinement.
      table.jsonb('aliases').nullable()
      table.jsonb('rihla').nullable()
      table.jsonb('teaching_periods').nullable()
      table.jsonb('contemporaries').nullable()
      table.jsonb('critiques').nullable()
      table.jsonb('teachers').nullable()
      table.jsonb('students').nullable()
      table.jsonb('sources').nullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
