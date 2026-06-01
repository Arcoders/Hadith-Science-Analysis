import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Fuzzy resolution support for the شيخ/تلميذ graph (plan §3.7). Adds a
 * `resolution_method` (exact | fuzzy | manual) and a third status `suggested`
 * for fuzzy candidates awaiting human confirmation (merge candidates — never a
 * blind merge). Backfills the existing exact matches.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('narrator_relations', (table) => {
      table.string('resolution_method').nullable() // exact | fuzzy | manual
    })

    this.defer(async (db) => {
      // Allow the new 'suggested' status (swap the CHECK constraint by whatever
      // name knex gave it).
      await db.rawQuery(`
        DO $$
        DECLARE cname text;
        BEGIN
          SELECT conname INTO cname FROM pg_constraint
           WHERE conrelid = 'narrator_relations'::regclass AND contype = 'c'
             AND pg_get_constraintdef(oid) LIKE '%resolution_status%';
          IF cname IS NOT NULL THEN
            EXECUTE 'ALTER TABLE narrator_relations DROP CONSTRAINT ' || quote_ident(cname);
          END IF;
        END $$;
      `)
      await db.rawQuery(`
        ALTER TABLE narrator_relations
        ADD CONSTRAINT narrator_relations_resolution_status_check
        CHECK (resolution_status IN ('resolved', 'unresolved', 'suggested'))
      `)
      await db.rawQuery(`
        UPDATE narrator_relations SET resolution_method = 'exact'
        WHERE resolution_status = 'resolved' AND resolution_method IS NULL
      `)
    })
  }

  async down() {
    this.defer(async (db) => {
      await db.rawQuery(
        `UPDATE narrator_relations SET resolution_status = 'unresolved', related_narrator_id = NULL WHERE resolution_status = 'suggested'`
      )
      await db.rawQuery(
        `ALTER TABLE narrator_relations DROP CONSTRAINT IF EXISTS narrator_relations_resolution_status_check`
      )
      await db.rawQuery(`
        ALTER TABLE narrator_relations
        ADD CONSTRAINT narrator_relations_resolution_status_check
        CHECK (resolution_status IN ('resolved', 'unresolved'))
      `)
    })
    this.schema.alterTable('narrator_relations', (table) => {
      table.dropColumn('resolution_method')
    })
  }
}
