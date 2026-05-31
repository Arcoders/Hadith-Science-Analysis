/**
 * Typed loader for the golden dataset. Imports the JSON with an assertion to
 * keep the strict-mode contract. Schema validation lives in tests/golden/dataset.test.ts.
 */
import type { HadithGrade } from '@/engine'
import goldenJson from './hadiths.json' with { type: 'json' }

export type GoldenCategory = 'real' | 'diagnostic' | 'diagnostic-edge'
export type GoldenConfidence = 'high' | 'synthetic' | 'synthetic-review-needed'

export interface GoldenCase {
  id: string
  category: GoldenCategory
  confidence: GoldenConfidence
  source: string
  reference?: string
  isnad: string
  matn: string
  expectedGrade: HadithGrade
  expectedScoreRange: [number, number]
  expectedIllal: string[]
  notes: string
}

// The cast goes through `unknown` because TS infers `expectedScoreRange: number[]`
// and `expectedGrade: string` from the JSON. Runtime schema validation is done
// in tests/golden/dataset.test.ts.
export const GOLDEN_DATASET: readonly GoldenCase[] = goldenJson as unknown as readonly GoldenCase[]
