import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Soft delete for narrators (plan §2.4 — academic data is never physically
 * deleted). Adds `deleted_at` + a PARTIAL index over the live set (the hot path:
 * every read filters `WHERE deleted_at IS NULL`), and recreates the dashboard
 * materialized views so a trashed narrator no longer inflates the KPIs.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('narrators', (table) => {
      table.timestamp('deleted_at').nullable()
    })

    this.defer(async (db) => {
      await db.rawQuery(
        'CREATE INDEX idx_narrators_live ON narrators (id) WHERE deleted_at IS NULL'
      )

      // Recreate the KPI views to exclude trashed narrators (and their critiques).
      await db.rawQuery('DROP MATERIALIZED VIEW IF EXISTS mv_narrator_stats')
      await db.rawQuery('DROP MATERIALIZED VIEW IF EXISTS mv_corpus_kpis')

      await db.rawQuery(`
        CREATE MATERIALIZED VIEW mv_corpus_kpis AS
        SELECT
          (SELECT count(*) FROM narrators WHERE deleted_at IS NULL)                      AS total_narrators,
          (SELECT count(*) FROM hadiths)                                                AS total_hadiths,
          (SELECT count(*) FROM collections)                                            AS total_collections,
          (SELECT count(*) FROM narrator_critiques)                                     AS total_critiques,
          (SELECT count(*) FROM narrator_relations)                                     AS total_relations,
          (SELECT count(*) FROM narrator_relations WHERE resolution_status='resolved')  AS resolved_relations,
          (SELECT count(*) FROM narrator_relations WHERE resolution_status='suggested') AS suggested_relations,
          (SELECT count(*) FROM narrator_relations WHERE resolution_status='unresolved')AS unresolved_relations
      `)

      await db.rawQuery(`
        CREATE MATERIALIZED VIEW mv_narrator_stats AS
        SELECT
          n.layer,
          count(*)                                          AS narrator_count,
          round(avg(n.grade_value)::numeric, 3)            AS avg_grade,
          count(*) FILTER (WHERE n.mudallis)               AS mudallis_count,
          round(avg(coalesce(cc.cnt, 0))::numeric, 2)      AS avg_critiques
        FROM narrators n
        LEFT JOIN (
          SELECT narrator_id, count(*) AS cnt FROM narrator_critiques GROUP BY narrator_id
        ) cc ON cc.narrator_id = n.id
        WHERE n.deleted_at IS NULL
        GROUP BY n.layer
        ORDER BY n.layer
      `)
    })
  }

  async down() {
    this.defer(async (db) => {
      await db.rawQuery('DROP MATERIALIZED VIEW IF EXISTS mv_narrator_stats')
      await db.rawQuery('DROP MATERIALIZED VIEW IF EXISTS mv_corpus_kpis')
      await db.rawQuery('DROP INDEX IF EXISTS idx_narrators_live')

      // Restore the pre-soft-delete views (0013) so a rollback is faithful.
      await db.rawQuery(`
        CREATE MATERIALIZED VIEW mv_corpus_kpis AS
        SELECT
          (SELECT count(*) FROM narrators)                                              AS total_narrators,
          (SELECT count(*) FROM hadiths)                                                AS total_hadiths,
          (SELECT count(*) FROM collections)                                            AS total_collections,
          (SELECT count(*) FROM narrator_critiques)                                     AS total_critiques,
          (SELECT count(*) FROM narrator_relations)                                     AS total_relations,
          (SELECT count(*) FROM narrator_relations WHERE resolution_status='resolved')  AS resolved_relations,
          (SELECT count(*) FROM narrator_relations WHERE resolution_status='suggested') AS suggested_relations,
          (SELECT count(*) FROM narrator_relations WHERE resolution_status='unresolved')AS unresolved_relations
      `)
      await db.rawQuery(`
        CREATE MATERIALIZED VIEW mv_narrator_stats AS
        SELECT
          n.layer,
          count(*)                                          AS narrator_count,
          round(avg(n.grade_value)::numeric, 3)            AS avg_grade,
          count(*) FILTER (WHERE n.mudallis)               AS mudallis_count,
          round(avg(coalesce(cc.cnt, 0))::numeric, 2)      AS avg_critiques
        FROM narrators n
        LEFT JOIN (
          SELECT narrator_id, count(*) AS cnt FROM narrator_critiques GROUP BY narrator_id
        ) cc ON cc.narrator_id = n.id
        GROUP BY n.layer
        ORDER BY n.layer
      `)
    })

    this.schema.alterTable('narrators', (table) => {
      table.dropColumn('deleted_at')
    })
  }
}
