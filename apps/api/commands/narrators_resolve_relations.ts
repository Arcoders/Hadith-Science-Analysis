import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import type { NarratorRecord } from '@sona/engine'
import { bestNarratorMatch, jaroWinkler, normName } from '@sona/engine'
import Narrator from '#models/narrator'
import NarratorRelation from '#models/narrator_relation'

type Candidate = NarratorRecord & { __pgId: number; __unknown?: boolean }

/** jaroWinkler ≥ this on the normalized names → auto-resolve; below (but still
 * matched by the engine's 0.52 threshold) → `suggested` for human review. */
const AUTO_RESOLVE = 0.95

/**
 * Fuzzy-resolves the `unresolved` شيخ/تلميذ relations (plan §3.7) using the
 * engine's `bestNarratorMatch` (jaroWinkler, calibrated). High-confidence
 * matches are applied (resolution_method='fuzzy'); the rest become `suggested`
 * merge candidates for editorial confirmation — never a blind merge. Re-runnable.
 *
 *   node ace narrators:resolve-relations
 */
export default class NarratorsResolveRelations extends BaseCommand {
  static commandName = 'narrators:resolve-relations'
  static description = 'Fuzzy-resolve unresolved شيخ/تلميذ relations via the engine matcher'
  static options: CommandOptions = { startApp: true }

  async run() {
    const narrators = await Narrator.query().select('id', 'name', 'aliases', 'layer')
    const corpus = narrators.map(
      (n) =>
        ({
          name: n.name,
          aliases: n.aliases ?? undefined,
          layer: n.layer,
          __pgId: n.id,
        }) as unknown as Candidate
    )

    const unresolved = await NarratorRelation.query().where('resolutionStatus', 'unresolved')
    this.logger.info(
      `Resolving ${unresolved.length} unresolved relations against ${corpus.length} narrators...`
    )

    let resolved = 0
    let suggested = 0
    let stillUnresolved = 0

    for (const rel of unresolved) {
      const match = bestNarratorMatch(rel.relatedName, corpus) as Candidate
      const pgId = match.__pgId
      if (match.__unknown || pgId === undefined || pgId === rel.narratorId) {
        stillUnresolved++
        continue
      }
      const conf = jaroWinkler(normName(rel.relatedName), normName(match.name))
      rel.relatedNarratorId = pgId
      rel.confidence = Math.round(conf * 1000) / 1000
      rel.resolutionMethod = 'fuzzy'
      if (conf >= AUTO_RESOLVE) {
        rel.resolutionStatus = 'resolved'
        resolved++
      } else {
        rel.resolutionStatus = 'suggested'
        suggested++
      }
      await rel.save()
    }

    this.logger.info(
      `Done. auto-resolved=${resolved} suggested=${suggested} still-unresolved=${stillUnresolved}`
    )
  }
}
