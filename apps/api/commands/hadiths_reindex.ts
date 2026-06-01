import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { normText } from '@sona/engine'
import db from '@adonisjs/lucid/services/db'

/**
 * Backfills hadiths.matn_norm / isnad_norm with the engine's `normText`
 * (ADR-013) so the generated `search_vector` is populated for FTS. Idempotent;
 * run once after migration 0010 (the harvester writes the norm columns going
 * forward). Cursor-batched.
 *
 *   node ace hadiths:reindex
 */
export default class HadithsReindex extends BaseCommand {
  static commandName = 'hadiths:reindex'
  static description = 'Populate hadiths.matn_norm/isnad_norm (engine normText) for FTS'
  static options: CommandOptions = { startApp: true }

  async run() {
    const BATCH = 1000
    let cursor = 0
    let done = 0
    for (;;) {
      const rows = await db
        .from('hadiths')
        .select('id', 'matn_text', 'isnad_text')
        .where('id', '>', cursor)
        .orderBy('id', 'asc')
        .limit(BATCH)
      if (rows.length === 0) break

      await db.transaction(async (trx) => {
        for (const r of rows) {
          await trx
            .from('hadiths')
            .where('id', r.id)
            .update({ matn_norm: normText(r.matn_text), isnad_norm: normText(r.isnad_text) })
        }
      })

      cursor = rows[rows.length - 1].id
      done += rows.length
      this.logger.info(`reindexed ${done} (up to id ${cursor})`)
    }
    this.logger.info(`Done. Reindexed ${done} hadiths.`)
  }
}
