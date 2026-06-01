import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import db from '@adonisjs/lucid/services/db'

/**
 * Refreshes the dashboard materialized views (plan §2.3 / §4). Meant to run on a
 * schedule (or after a bulk import / editorial approval). Idempotent, fast on
 * this corpus size.
 *
 *   node ace stats:refresh
 */
export default class StatsRefresh extends BaseCommand {
  static commandName = 'stats:refresh'
  static description =
    'Refresh the dashboard materialized views (mv_corpus_kpis, mv_narrator_stats)'
  static options: CommandOptions = { startApp: true }

  async run() {
    await db.rawQuery('REFRESH MATERIALIZED VIEW mv_corpus_kpis')
    await db.rawQuery('REFRESH MATERIALIZED VIEW mv_narrator_stats')
    this.logger.success('Refreshed mv_corpus_kpis + mv_narrator_stats')
  }
}
