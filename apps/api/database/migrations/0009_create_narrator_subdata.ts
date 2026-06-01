import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Normalize the narrator sub-data that currently lives in JSONB columns into
 * proper relational tables (plan §2.1 / §3): جرح وتعديل (critiques), academic
 * provenance (sources) and the شيخ/تلميذ graph (relations). Populated by
 * `node ace narrators:normalize` from the existing data.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('narrator_critiques', (table) => {
      table.increments('id')
      table
        .integer('narrator_id')
        .notNullable()
        .unsigned()
        .references('id')
        .inTable('narrators')
        .onDelete('CASCADE')
      table.integer('position').notNullable().defaultTo(0)
      table.string('scholar').notNullable()
      table.text('opinion').notNullable().defaultTo('')
      table.decimal('grade', 4, 3).nullable() // جرح/تعديل value in [0,1]
      table.timestamp('created_at')
      table.timestamp('updated_at')
      table.index(['narrator_id'], 'idx_critiques_narrator')
    })

    this.schema.createTable('narrator_sources', (table) => {
      table.increments('id')
      table
        .integer('narrator_id')
        .notNullable()
        .unsigned()
        .references('id')
        .inTable('narrators')
        .onDelete('CASCADE')
      table.integer('position').notNullable().defaultTo(0)
      table.string('work').notNullable() // taqrib | kashif | tahdhib | jarh | mizan | siyar | lisan | other
      table.integer('volume').nullable()
      table.integer('page').nullable()
      table.integer('entry').nullable()
      table.text('note').nullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
      table.index(['narrator_id'], 'idx_sources_narrator')
    })

    this.schema.createTable('narrator_relations', (table) => {
      table.increments('id')
      table
        .integer('narrator_id')
        .notNullable()
        .unsigned()
        .references('id')
        .inTable('narrators')
        .onDelete('CASCADE')
      // 'teacher' = related is a شيخ of narrator; 'student' = related is a تلميذ.
      table
        .enum('direction', ['teacher', 'student'], {
          useNative: false,
          enumName: 'relation_direction',
        })
        .notNullable()
      table.string('related_name').notNullable()
      table.string('related_name_norm').notNullable()
      table
        .integer('related_narrator_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('narrators')
        .onDelete('SET NULL')
      table.decimal('confidence', 4, 3).notNullable().defaultTo(0)
      table
        .enum('resolution_status', ['resolved', 'unresolved'], {
          useNative: false,
          enumName: 'relation_resolution',
        })
        .notNullable()
        .defaultTo('unresolved')
      table.timestamp('created_at')
      table.timestamp('updated_at')
      table.index(['narrator_id'], 'idx_relations_narrator')
      table.index(['related_narrator_id'], 'idx_relations_related')
      table.index(['resolution_status'], 'idx_relations_status')
    })
  }

  async down() {
    this.schema.dropTable('narrator_relations')
    this.schema.dropTable('narrator_sources')
    this.schema.dropTable('narrator_critiques')
  }
}
