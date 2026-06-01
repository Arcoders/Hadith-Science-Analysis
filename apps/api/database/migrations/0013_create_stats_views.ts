import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Materialized views for the dashboard KPIs (plan §2.3 / §4). The corpus is
 * near-immutable, so these expensive cross-table aggregates are cached and
 * refreshed by a job (`node ace stats:refresh`) rather than computed per request.
 * Operational counters (proposals/analyses throughput) stay live in the endpoint.
 */
export default class extends BaseSchema {
  async up() {
    this.defer(async (db) => {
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
  }

  async down() {
    this.defer(async (db) => {
      await db.rawQuery('DROP MATERIALIZED VIEW IF EXISTS mv_narrator_stats')
      await db.rawQuery('DROP MATERIALIZED VIEW IF EXISTS mv_corpus_kpis')
    })
  }
}
