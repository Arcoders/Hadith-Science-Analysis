/**
 * Analysis composition root (server-side).
 *
 * The engine in `@sona/engine` is PURE and data-agnostic — the same isomorphic
 * code the web client runs offline. Here it is bound to the **Postgres-backed**
 * narrator corpus via `loadNarratorRecords()` (plan §2). The engine is built
 * lazily on first use and cached, so the corpus is read once at startup.
 *
 * Concurrency: the default-profile engine has immutable weights, so a single
 * shared instance is safe across requests. Per-profile pooling arrives with
 * `calibration_profiles` (plan §1.2.1 / §6.1). When narrators are edited, the
 * cached engine should be invalidated — a hook for the editorial workflow.
 */
import { Engine, analyzeHadith, type AnalysisInput, type AnalysisResult } from '@sona/engine'
import { loadNarratorRecords } from '#modules/narrators/narrator_repository'

let enginePromise: Promise<Engine> | null = null

function getEngine(): Promise<Engine> {
  if (!enginePromise) {
    enginePromise = loadNarratorRecords().then((records) => new Engine(records))
  }
  return enginePromise
}

export async function analyze(input: AnalysisInput): Promise<AnalysisResult> {
  const engine = await getEngine()
  return analyzeHadith(engine, input)
}
