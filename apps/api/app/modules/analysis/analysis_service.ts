/**
 * Analysis composition root (server-side).
 *
 * The engine in `@sona/engine` is PURE and data-agnostic — the same isomorphic
 * code the web client runs offline. Here it is bound to the **Postgres-backed**
 * narrator corpus via `loadNarratorRecords()` (plan §2). The corpus is read once
 * and cached; the default-profile engine has immutable weights, so one shared
 * instance is safe across requests. Reproduction builds a throwaway engine with
 * the stored profile (plan §1.2.1 / §6.1) — never mutating the shared one.
 *
 * Cache coherence: editorial mutations call `invalidateEngineCache()` (after the
 * transaction commits, via DatasetVersionService), so the next analysis reloads
 * the updated corpus instead of serving a stale verdict.
 */
import {
  Engine,
  analyzeHadith,
  analyzeMultiChain,
  type AnalysisInput,
  type AnalysisResult,
  type MultiChainResult,
  type CalibrationProfile as EngineProfile,
  type HadithGrade,
  type NarratorRecord,
} from '@sona/engine'
import db from '@adonisjs/lucid/services/db'
import { loadNarratorRecords } from '#modules/narrators/narrator_repository'
import Analysis from '#models/analysis'
import CalibrationProfile from '#models/calibration_profile'
import DatasetVersion from '#models/dataset_version'
import MultiChainAnalysis from '#models/multi_chain_analysis'
import CorroborationLink from '#models/corroboration_link'
import { ENGINE_VERSION } from '#modules/analysis/versioning'

let recordsPromise: Promise<NarratorRecord[]> | null = null
function getRecords(): Promise<NarratorRecord[]> {
  if (!recordsPromise) recordsPromise = loadNarratorRecords()
  return recordsPromise
}

let defaultEngine: Engine | null = null
async function getEngine(): Promise<Engine> {
  if (!defaultEngine) defaultEngine = new Engine(await getRecords())
  return defaultEngine
}

/**
 * Drops the cached corpus + default engine so the next analysis reloads from the
 * (mutated) database. Called after an editorial corpus change commits. Cheap:
 * the reload happens lazily on the next `getEngine()`/`getRecords()`.
 */
export function invalidateEngineCache(): void {
  recordsPromise = null
  defaultEngine = null
}

export async function analyze(input: AnalysisInput): Promise<AnalysisResult> {
  return analyzeHadith(await getEngine(), input)
}

/** متابعات/شواهد across several طرق (plan §6.1). */
export async function analyzeMulti(inputs: readonly AnalysisInput[]): Promise<MultiChainResult> {
  return analyzeMultiChain(await getEngine(), inputs)
}

/**
 * Persists a multi-chain verdict + its corroborators, pinned to the default
 * profile + current dataset version (§6.1). `inputs` is stored so /reproduce can
 * re-run. The header row and its links are written in one transaction.
 */
export async function persistMultiChain(
  result: MultiChainResult,
  inputs: AnalysisInput[],
  userId: number | null
): Promise<MultiChainAnalysis> {
  const profile = await CalibrationProfile.query().where('isDefault', true).firstOrFail()
  const dataset = await DatasetVersion.query().orderBy('id', 'desc').firstOrFail()

  return db.transaction(async (trx) => {
    const mc = await MultiChainAnalysis.create(
      {
        engineVersion: ENGINE_VERSION,
        calibrationProfileId: profile.id,
        datasetVersionId: dataset.id,
        primaryIndex: result.primaryIndex,
        chainCount: result.chains.length,
        baseGrade: result.baseGrade,
        finalGrade: result.finalGrade,
        corroborationBonus: result.corroborationBonus,
        elevated: result.elevated,
        notes: result.notes,
        inputs,
        userId,
      },
      { client: trx }
    )
    if (result.corroborators.length) {
      await CorroborationLink.createMany(
        result.corroborators.map((c) => ({
          multiChainId: mc.id,
          chainIndex: c.index,
          kind: c.kind,
          matnJaccard: c.matnJaccard,
          independence: c.independence,
          counts: c.counts,
        })),
        { client: trx }
      )
    }
    return mc
  })
}

/** Re-runs a stored multi-chain analysis with its own profile (§6.1). */
export async function reproduceMultiChain(
  mc: MultiChainAnalysis
): Promise<{ baseGrade: HadithGrade; finalGrade: HadithGrade; corroborationBonus: number }> {
  const profile = await CalibrationProfile.findOrFail(mc.calibrationProfileId)
  const engine = new Engine(await getRecords(), {
    weights: profile.weights,
    thresholds: profile.thresholds,
  } as EngineProfile)
  const result = analyzeMultiChain(engine, mc.inputs)
  return {
    baseGrade: result.baseGrade,
    finalGrade: result.finalGrade,
    corroborationBonus: result.corroborationBonus,
  }
}

/**
 * Persists a verdict pinned to the default profile + current dataset version, so
 * it can be reproduced later (§6.1). Immutable: callers never update an analysis.
 */
export async function persistAnalysis(
  result: AnalysisResult,
  userId: number | null
): Promise<Analysis> {
  const profile = await CalibrationProfile.query().where('isDefault', true).firstOrFail()
  const dataset = await DatasetVersion.query().orderBy('id', 'desc').firstOrFail()
  return Analysis.create({
    isnadText: result.isnad,
    matnText: result.matn,
    engineVersion: ENGINE_VERSION,
    calibrationProfileId: profile.id,
    datasetVersionId: dataset.id,
    score: result.score,
    classify: result.classify,
    breakdown: result.breakdown,
    userId,
  })
}

/**
 * Re-runs a stored analysis with its OWN calibration profile (§6.1). The
 * contract: same isnad/matn + same weights/thresholds → identical score/classify
 * (subject to the same engine + corpus). Returns just the reproducible verdict.
 */
export async function reproduceAnalysis(
  analysis: Analysis
): Promise<{ score: number; classify: HadithGrade }> {
  const profile = await CalibrationProfile.findOrFail(analysis.calibrationProfileId)
  const engine = new Engine(await getRecords(), {
    weights: profile.weights,
    thresholds: profile.thresholds,
  } as EngineProfile)
  const result = analyzeHadith(engine, { isnad: analysis.isnadText, matn: analysis.matnText })
  return { score: result.score, classify: result.classify }
}
