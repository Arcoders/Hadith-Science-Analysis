import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Fixed-window rate-limit counters (plan §6.5 / §10.3). One row per
 * `${bucket}:${identity}` key, self-healing when the window elapses — so the
 * table is bounded by the number of distinct callers, not by request volume
 * (no window-key proliferation, no GC needed). `key` is the PK for the atomic
 * upsert (`ON CONFLICT (key)`).
 */
export default class extends BaseSchema {
  protected tableName = 'rate_limits'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.string('key').primary()
      table.integer('count').notNullable().defaultTo(0)
      table.bigInteger('window_start_ms').notNullable()
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
