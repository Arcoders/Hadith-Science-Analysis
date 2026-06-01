import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

const num = (v: unknown) => Number(v ?? 0)

/**
 * Dashboard KPIs (plan §4). Stable corpus aggregates come from the materialized
 * views (refreshed by `stats:refresh`); operational throughput (proposals,
 * analyses) is queried live so it is always current. Gated by `audit.read`.
 */
export default class StatsController {
  /** GET /api/v1/admin/stats */
  async index({ response }: HttpContext) {
    const kpisRow = await db.from('mv_corpus_kpis').first()
    const corpus = {
      totalNarrators: num(kpisRow?.total_narrators),
      totalHadiths: num(kpisRow?.total_hadiths),
      totalCollections: num(kpisRow?.total_collections),
      totalCritiques: num(kpisRow?.total_critiques),
      relations: {
        total: num(kpisRow?.total_relations),
        resolved: num(kpisRow?.resolved_relations),
        suggested: num(kpisRow?.suggested_relations),
        unresolved: num(kpisRow?.unresolved_relations),
      },
    }

    const layerRows = await db.from('mv_narrator_stats').select('*')
    const byLayer = layerRows.map((r) => ({
      layer: num(r.layer),
      narratorCount: num(r.narrator_count),
      avgGrade: r.avg_grade === null ? null : Number(r.avg_grade),
      mudallisCount: num(r.mudallis_count),
      avgCritiques: r.avg_critiques === null ? null : Number(r.avg_critiques),
    }))

    const proposalsByStatus = await this.groupCount('change_proposals', 'status')
    const analysesByGrade = await this.groupCount('analyses', 'classify')
    const hadithsByCollection = await db
      .from('hadiths as h')
      .join('collections as c', 'c.id', 'h.collection_id')
      .select('c.slug as key')
      .count('* as count')
      .groupBy('c.slug')
      .then((rows) => rows.map((r) => ({ key: r.key, count: num(r.count) })))

    return response.ok({ corpus, byLayer, proposalsByStatus, analysesByGrade, hadithsByCollection })
  }

  /** Live `GROUP BY <column>` count, returned as `{ key, count }[]`. */
  private async groupCount(table: string, column: string) {
    const rows = await db.from(table).select(`${column} as key`).count('* as count').groupBy(column)
    return rows.map((r) => ({ key: r.key, count: num(r.count) }))
  }
}
