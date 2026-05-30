# Golden Dataset — Hadith Classification Baseline

## Purpose

This dataset is the ground-truth reference against which the engine's classification accuracy is measured. It is **not** the final calibration target — F5 will use it to optimize heuristic constants via cross-validation.

## Composition (F3 baseline, 22 entries)

| Category | Count | Confidence | Source |
|---|---|---|---|
| `real` | 2 | high | الصحيحان (متفق عليه, السلسلة الذهبية) |
| `diagnostic` | 13 | synthetic | Hand-designed chains using DB narrators to exercise specific engine paths |
| `diagnostic` (review-needed) | 2 | synthetic-review-needed | Cases whose expected grade depends on DB-specific narrator flags (e.g., `mudallis`) |
| `diagnostic-edge` | 5 | synthetic | Edge cases: empty isnad, self-loop, tashkeel, layer gaps, all-unknown |

## Schema

```ts
interface GoldenCase {
  id: string                       // unique kebab-case identifier
  category: 'real' | 'diagnostic' | 'diagnostic-edge'
  confidence: 'high' | 'synthetic' | 'synthetic-review-needed'
  source: string                   // citation or "synthetic-diagnostic"
  reference?: string               // bibliographic reference (real only)
  isnad: string                    // textual isnad as fed to the engine
  matn: string                     // textual matn
  expectedGrade: HadithGrade       // صحيح | حسن | حسن لغيره | ضعيف | ضعيف جداً | موضوع
  expectedScoreRange: [number, number]   // inclusive range for engine.overall
  expectedIllal: string[]          // illa types expected to be detected
  notes: string                    // rationale + known caveats
}
```

## Sourcing methodology

### `real` (confidence: high)
Hadiths whose grade is universally documented in primary references. The isnad is reproduced from the published source. Two entries in this baseline:
- **real-bukhari-1**: حديث النية — البخاري ١, متفق عليه, الألباني صحيح.
- **real-silsila-dhahab**: السلسلة الذهبية مالك→نافع→ابن عمر — universally cited as the most-authentic chain.

### `diagnostic` (confidence: synthetic)
Chains designed by hand using narrators present in [src/data/narrators/db.ts](../narrators/db.ts), with a clear rationale for the expected output. The expected grade is derived from the engine's documented logic, not from an external authoritative grading. Used to verify the engine's behavior on canonical scenarios.

### `diagnostic` (confidence: synthetic-review-needed)
Diagnostic cases whose expected output depends on DB-specific flags (e.g., whether `الأعمش` is flagged as `mudallis: true` in the current DB). These should be re-verified after F4 (DB expansion) and may be re-classified.

### `diagnostic-edge` (confidence: synthetic)
Edge cases probing the parser, normalizer, and degenerate-chain handling.

## Expansion plan

The plan target is 30-50 entries. To reach 30:
- Add 4-6 more `real` entries from الصحيحان (requires confident isnads from primary references — recommended human verification).
- Add 2-3 `real` from موضوعات ابن الجوزي or السلسلة الضعيفة للألباني for confirmed موضوع labels.

To reach 50:
- Add `real` entries from سنن الترمذي with explicit `حكم الترمذي`.
- Add متابعات/شواهد pairs for F13 multi-chain detection.

**Each new `real` entry MUST cite its primary source with volume + page.**

## Why we measure baseline first

The engine's heuristic constants (meeting base 0.40, bonificadores +0.20/+0.25, classify thresholds 85/70/55/40/25) were chosen by feel. Running this dataset through the un-calibrated engine produces the **baseline F1**. F5 then uses cross-validated optimization to improve those constants while keeping a hold-out set untouched. Without this baseline, calibration has nothing to improve over.

See [CALIBRATION.md](../../../CALIBRATION.md) for the recorded baseline metrics.
