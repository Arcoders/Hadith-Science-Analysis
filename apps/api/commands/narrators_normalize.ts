import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { normName } from '@sona/engine'
import Narrator from '#models/narrator'
import NarratorCritique from '#models/narrator_critique'
import NarratorSourceModel from '#models/narrator_source'
import NarratorRelation from '#models/narrator_relation'

interface CritiqueRow {
  narratorId: number
  position: number
  scholar: string
  opinion: string
  grade: number | null
}
interface SourceRow {
  narratorId: number
  position: number
  work: string
  volume: number | null
  page: number | null
  entry: number | null
  note: string | null
}
interface RelationRow {
  narratorId: number
  direction: 'teacher' | 'student'
  relatedName: string
  relatedNameNorm: string
  relatedNarratorId: number | null
  confidence: number
  resolutionStatus: 'resolved' | 'unresolved'
}

/**
 * Normalizes the narrator sub-data held in JSONB columns (critiques, sources,
 * teachers/students) into the relational tables (plan §2.1 / §3). شيخ/تلميذ
 * names are resolved to real narrators by exact normalized-name match (the same
 * engine normalizer used everywhere, ADR-013); ambiguous (multiple matches) or
 * unknown names stay unresolved for the editorial queue (§3.7 — never blind
 * merge). Idempotent: rebuilds the three tables on every run.
 *
 *   node ace narrators:normalize
 */
export default class NarratorsNormalize extends BaseCommand {
  static commandName = 'narrators:normalize'
  static description = 'Normalize narrator critiques/sources/relations from JSONB into tables'
  static options: CommandOptions = { startApp: true }

  async run() {
    const narrators = await Narrator.query().orderBy('id', 'asc')
    this.logger.info(`Loaded ${narrators.length} narrators`)

    // name_norm -> [ids] for شيخ/تلميذ resolution.
    const byNorm = new Map<string, number[]>()
    for (const n of narrators) {
      const k = normName(n.name)
      const arr = byNorm.get(k)
      if (arr) arr.push(n.id)
      else byNorm.set(k, [n.id])
    }

    const resolve = (selfId: number, rawName: string) => {
      const norm = normName(rawName)
      const cands = (byNorm.get(norm) ?? []).filter((id) => id !== selfId)
      if (cands.length === 1) {
        return { id: cands[0], confidence: 1, status: 'resolved' as const, norm }
      }
      return { id: null, confidence: 0, status: 'unresolved' as const, norm }
    }

    const critiques: CritiqueRow[] = []
    const sources: SourceRow[] = []
    const relations: RelationRow[] = []

    for (const n of narrators) {
      ;(n.critiques ?? []).forEach((c, i) => {
        critiques.push({
          narratorId: n.id,
          position: i,
          scholar: c.scholar,
          opinion: c.opinion,
          grade: c.grade ?? null,
        })
      })
      ;(n.sources ?? []).forEach((s, i) => {
        sources.push({
          narratorId: n.id,
          position: i,
          work: s.work,
          volume: s.volume ?? null,
          page: s.page ?? null,
          entry: s.entry ?? null,
          note: s.note ?? null,
        })
      })
      for (const name of n.teachers ?? []) {
        const r = resolve(n.id, name)
        relations.push({
          narratorId: n.id,
          direction: 'teacher',
          relatedName: name,
          relatedNameNorm: r.norm,
          relatedNarratorId: r.id,
          confidence: r.confidence,
          resolutionStatus: r.status,
        })
      }
      for (const name of n.students ?? []) {
        const r = resolve(n.id, name)
        relations.push({
          narratorId: n.id,
          direction: 'student',
          relatedName: name,
          relatedNameNorm: r.norm,
          relatedNarratorId: r.id,
          confidence: r.confidence,
          resolutionStatus: r.status,
        })
      }
    }

    // Idempotent rebuild.
    await NarratorRelation.query().delete()
    await NarratorCritique.query().delete()
    await NarratorSourceModel.query().delete()

    await this.insertChunked(NarratorCritique, critiques)
    await this.insertChunked(NarratorSourceModel, sources)
    await this.insertChunked(NarratorRelation, relations)

    const resolved = relations.filter((r) => r.resolutionStatus === 'resolved').length
    const pct = relations.length ? Math.round((resolved / relations.length) * 100) : 0
    this.logger.info(
      `Normalized: critiques=${critiques.length} sources=${sources.length} ` +
        `relations=${relations.length} (resolved ${resolved}/${relations.length} = ${pct}%)`
    )
  }

  private async insertChunked<T extends CritiqueRow | SourceRow | RelationRow>(
    model: { createMany(rows: T[]): Promise<unknown> },
    rows: T[]
  ) {
    const CHUNK = 500
    for (let i = 0; i < rows.length; i += CHUNK) {
      await model.createMany(rows.slice(i, i + CHUNK))
    }
  }
}
