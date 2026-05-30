/**
 * Typed loader del golden dataset. Importa el JSON con assertion para mantener
 * el contrato strict mode. La validación de schema vive en tests/golden/dataset.test.ts.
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

// El cast pasa por `unknown` porque TS infiere `expectedScoreRange: number[]` y
// `expectedGrade: string` desde el JSON. La validación de schema en runtime se
// hace en tests/golden/dataset.test.ts.
export const GOLDEN_DATASET: readonly GoldenCase[] = goldenJson as unknown as readonly GoldenCase[]
