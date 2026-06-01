import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'hadiths'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('collection_id').notNullable().references('id').inTable('collections')
      table.integer('number_in_collection').notNullable()
      table.text('isnad_text').notNullable().defaultTo('')
      table.text('matn_text').notNullable().defaultTo('')
      table.text('full_text').notNullable().defaultTo('')
      table.string('grade_label').nullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
      table.unique(['collection_id', 'number_in_collection'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
