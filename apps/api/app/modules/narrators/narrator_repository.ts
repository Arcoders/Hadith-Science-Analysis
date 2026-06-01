import Narrator from '#models/narrator'
import { normName, type NarratorRecord } from '@sona/engine'

/**
 * Bridges the `narrators` table and the engine's `NarratorRecord` shape.
 *
 * `loadNarratorRecords()` is the server engine's narrator source (plan §2): it
 * replaces the bundled `@sona/narrator-data` corpus that fed the engine in the
 * previous increment. The bundle is now only used by the seeder.
 */

/** Stored row → engine record (used to construct the engine). */
export function rowToRecord(n: Narrator): NarratorRecord {
  const rec: NarratorRecord = {
    name: n.name,
    layer: n.layer,
    birth: n.birth,
    death: n.death,
    city: n.city,
    mudallis: n.mudallis,
    tadlisLevel: n.tadlisLevel,
    ikhtilat: n.ikhtilat,
    gradeText: n.gradeText,
    gradeValue: n.gradeValue,
    critiques: n.critiques ?? [],
    teachers: n.teachers ?? [],
    students: n.students ?? [],
  }
  if (n.aliases) rec.aliases = n.aliases
  if (n.rihla) rec.rihla = n.rihla
  if (n.teachingPeriods) rec.teachingPeriods = n.teachingPeriods
  if (n.contemporaries) rec.contemporaries = n.contemporaries
  if (n.sources) rec.sources = n.sources
  if (n.narratorType) rec.narratorType = n.narratorType as NarratorRecord['narratorType']
  if (n.isUnknown) rec.__unknown = true
  return rec
}

/** Engine record → DB insert row (used by the seeder). */
export function recordToRow(rec: NarratorRecord) {
  return {
    name: rec.name,
    nameNorm: normName(rec.name),
    layer: rec.layer,
    narratorType: rec.narratorType ?? null,
    birth: rec.birth,
    death: rec.death,
    city: rec.city,
    mudallis: rec.mudallis,
    tadlisLevel: rec.tadlisLevel,
    ikhtilat: rec.ikhtilat,
    gradeText: rec.gradeText,
    gradeValue: rec.gradeValue,
    isUnknown: rec.__unknown ?? false,
    aliases: rec.aliases ?? null,
    rihla: rec.rihla ?? null,
    teachingPeriods: rec.teachingPeriods ?? null,
    contemporaries: rec.contemporaries ?? null,
    critiques: rec.critiques ?? null,
    teachers: rec.teachers ?? null,
    students: rec.students ?? null,
    sources: rec.sources ?? null,
  }
}

/**
 * Loads the LIVE corpus as engine records (the server engine's source).
 *
 * Soft-deleted narrators (plan §2.4) are excluded so a trashed rawi stops
 * affecting analyses — the editorial bump invalidates the engine cache, so the
 * next analysis reloads without it.
 *
 * Order matters: `bestNarratorMatch` breaks ties by first match, so the records
 * must keep the bundle order (ORIGINAL → EXTRAS → TAQRIB = insertion id order)
 * for the server verdict to match the web. `Model.all()` returns id-DESC, so we
 * order id-ASC explicitly.
 */
export async function loadNarratorRecords(): Promise<NarratorRecord[]> {
  const rows = await Narrator.query().whereNull('deletedAt').orderBy('id', 'asc')
  return rows.map(rowToRecord)
}
