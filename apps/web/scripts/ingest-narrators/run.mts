/**
 * End-to-end orchestrator:
 *   data/raw/taqrib-tahdhib.txt
 *     → parse (segmentation + extractors)
 *     → validate (classify valid/review/rejected)
 *     → emit (TypeScript sharded per طبقة to src/data/narrators/taqrib/)
 *     → report to data/intermediate/taqrib-report.json
 *
 * Usage:
 *   npm run db:ingest:taqrib
 *
 * Output:
 *   - src/data/narrators/taqrib/layer-{1..10}.ts (shards committed)
 *   - src/data/narrators/taqrib/index.ts (barrel)
 *   - data/intermediate/taqrib-report.json (review + rejected, gitignored)
 *
 * Exit code 1 if: file does not exist, 0 entries parsed, or rejected rate
 * > 30% (a signal that the corpus format is not what's expected).
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseTaqrib, diagnosePreprocess } from './parse.mts'
import { classifyRecords } from './validate.mts'
import { emitShards } from './emit.mts'

const __dirname = dirname(fileURLToPath(import.meta.url))
// The raw input + intermediate report live in the repo-level data/ workspace;
// the generated narrator corpus is committed under the web app's src/.
const REPO_ROOT = resolve(__dirname, '../../../..')
const WEB_ROOT = resolve(__dirname, '../..')
const INPUT = resolve(REPO_ROOT, 'data/raw/taqrib-tahdhib.txt')
const OUT_TS = resolve(WEB_ROOT, 'src/data/narrators/taqrib')
const OUT_REPORT_DIR = resolve(REPO_ROOT, 'data/intermediate')
const OUT_REPORT = resolve(OUT_REPORT_DIR, 'taqrib-report.json')

function fail(msg: string): never {
  process.stderr.write(`✗ ${msg}\n`)
  process.exit(1)
}

if (!existsSync(INPUT)) {
  fail(
    `Input file not found: ${INPUT}\n` +
      `   Drop a الشاملة export of تقريب التهذيب at that path, then re-run.\n` +
      `   See data/raw/README.md for format details.`,
  )
}

const t0 = Date.now()
const corpus = readFileSync(INPUT, 'utf-8')
process.stdout.write(`✓ read ${corpus.length.toLocaleString()} chars from ${INPUT}\n`)

const records = parseTaqrib(corpus)
process.stdout.write(`✓ parsed ${records.length.toLocaleString()} entries\n`)

if (records.length === 0) {
  process.stderr.write('\n--- preprocessor diagnostic (first 800 chars) ---\n')
  process.stderr.write(diagnosePreprocess(corpus))
  process.stderr.write('\n--- /diagnostic ---\n')
  fail('parsed 0 entries — entry segmentation failed. Check format vs data/raw/README.md.')
}

const { valid, review, rejected } = classifyRecords(records)
const rejectRate = rejected.length / records.length
process.stdout.write(
  `  valid:    ${valid.length.toLocaleString()} (${((valid.length / records.length) * 100).toFixed(1)}%)\n`,
)
process.stdout.write(
  `  review:   ${review.length.toLocaleString()} (${((review.length / records.length) * 100).toFixed(1)}%)\n`,
)
process.stdout.write(
  `  rejected: ${rejected.length.toLocaleString()} (${(rejectRate * 100).toFixed(1)}%)\n`,
)

if (rejectRate > 0.3) {
  fail(`rejected rate ${(rejectRate * 100).toFixed(1)}% > 30% — probable format mismatch.`)
}

const { layers, total } = emitShards(
  valid.map((r) => r.record),
  { outDir: OUT_TS },
)
process.stdout.write(`✓ emitted ${valid.length} narrators to ${layers.length} shards: ${OUT_TS}\n`)
process.stdout.write(`  layers present: ${layers.join(', ')}\n`)

// Report (gitignored)
mkdirSync(OUT_REPORT_DIR, { recursive: true })
const report = {
  generated_at: new Date().toISOString(),
  input: INPUT,
  total_parsed: records.length,
  valid: valid.length,
  review: review.length,
  rejected: rejected.length,
  layers,
  total_emitted: total,
  review_sample: review.slice(0, 50).map((r) => ({
    entry: r.record.entry,
    name: r.record.name,
    issues: r.issues,
  })),
  rejected_sample: rejected.slice(0, 50).map((r) => ({
    entry: r.record.entry,
    name: r.record.name,
    issues: r.issues,
  })),
}
writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2) + '\n', 'utf-8')
process.stdout.write(`✓ report: ${OUT_REPORT}\n`)

process.stdout.write(`done in ${((Date.now() - t0) / 1000).toFixed(2)}s\n`)
process.stdout.write(`\nNext: re-export NARRATORS_DB_TAQRIB from src/data/narrators/index.ts\n`)
process.stdout.write(`Then:  npm run golden:baseline  to measure DB expansion impact.\n`)
