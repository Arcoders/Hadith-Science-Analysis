/**
 * Extracts NARRATORS_DB from c:/SONA/js/narrators.js and writes it to
 * src/data/narrators/db.ts as a typed TS file. Re-run if upstream changes.
 *
 *   node scripts/port-db.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SOURCE = resolve(__dirname, '../../SONA/js/narrators.js')
const OUT = resolve(__dirname, '../src/data/narrators/db.ts')

const src = readFileSync(SOURCE, 'utf-8')
const m = src.match(/const NARRATORS_DB = (\[[\s\S]*?\n\]);/)
if (!m) {
  console.error('NARRATORS_DB literal not found in', SOURCE)
  process.exit(1)
}

const header = `// Auto-ported from c:/SONA/js/narrators.js — the frozen 140-narrator baseline.
// Do not edit by hand. Re-run \`node scripts/port-db.mjs\` if upstream changes.
// New narrators live in db-extras.ts; the combined DB is exported from index.ts.
import type { NarratorRecord } from '../../engine/types'

export const NARRATORS_DB_ORIGINAL: NarratorRecord[] = `

writeFileSync(OUT, header + m[1] + '\n', 'utf-8')
console.log(`✓ wrote ${OUT}`)
