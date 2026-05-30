/**
 * Validadores de integridad sobre el corpus de narradores.
 *
 * Se aplican reglas distintas a:
 *   - NARRATORS_DB_ORIGINAL: garantías mínimas (es port literal del JS, no
 *     podemos forzar `sources` retroactivamente).
 *   - NARRATORS_DB_EXTRAS: reglas estrictas — `sources` obligatorio, todos
 *     los campos coherentes, gradeText reconocido por GRADE_MAP.
 *
 * El conjunto de tests es la red de seguridad de F4: una entrada mal escrita
 * cae aquí antes de tocar producción.
 */
import { describe, it, expect } from 'vitest'
import {
  NARRATORS_DB_ORIGINAL,
  NARRATORS_DB_EXTRAS,
  GRADE_MAP,
  type NarratorRecord,
} from '@/engine'

const VALID_LAYERS = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
const VALID_TADLIS = new Set([0, 1, 2, 3])

/** Ventana razonable de fallecimiento por طبقة (años hijri). Holgada — las
 *  fronteras clásicas son convenciones, no absolutas. ±15 años de tolerancia. */
const LAYER_DEATH_WINDOW: Record<number, [number, number]> = {
  1: [10, 110], // الصحابة
  2: [60, 130], // كبار التابعين
  3: [80, 150], // أوساط التابعين
  4: [100, 170],
  5: [110, 190],
  6: [130, 220],
  7: [160, 250],
  8: [180, 270],
  9: [200, 290],
  10: [210, 330],
}

/** Nombres exentos del check por ser placeholders sintéticos del JS original. */
const VALIDATOR_EXEMPT = new Set(['راوٍ مجهول'])

function describeBaseInvariants(
  label: string,
  db: readonly NarratorRecord[],
  strictSources: boolean,
) {
  describe(`${label} (${db.length} entries)`, () => {
    it('all names are unique', () => {
      const names = db.map((n) => n.name)
      const dupes = names.filter((n, i) => names.indexOf(n) !== i)
      expect(dupes, `duplicates: ${dupes.join(', ')}`).toEqual([])
    })

    describe.each(db)('$name', (n) => {
      it('layer is in [0..10]', () => {
        expect(VALID_LAYERS.has(n.layer)).toBe(true)
      })

      it('tadlisLevel is in [0..3]', () => {
        expect(VALID_TADLIS.has(n.tadlisLevel)).toBe(true)
      })

      it('mudallis flag matches tadlisLevel', () => {
        if (n.mudallis) {
          expect(
            n.tadlisLevel,
            `${n.name} mudallis=true requires tadlisLevel ≥ 1`,
          ).toBeGreaterThanOrEqual(1)
        }
      })

      it('gradeValue is in [0, 1]', () => {
        expect(n.gradeValue).toBeGreaterThanOrEqual(0)
        expect(n.gradeValue).toBeLessThanOrEqual(1)
      })

      it('birth ≤ death (when both known)', () => {
        if (n.birth != null && n.death != null) {
          expect(
            n.birth,
            `${n.name}: birth ${n.birth} should ≤ death ${n.death}`,
          ).toBeLessThanOrEqual(n.death)
        }
      })

      it('death year coherent with layer (loose window)', () => {
        if (n.death == null || n.layer === 0) return
        if (VALIDATOR_EXEMPT.has(n.name)) return
        const window = LAYER_DEATH_WINDOW[n.layer]
        if (!window) return
        const [lo, hi] = window
        expect(
          n.death,
          `${n.name}: death ${n.death} outside layer ${n.layer} window [${lo}..${hi}]`,
        ).toBeGreaterThanOrEqual(lo)
        expect(n.death).toBeLessThanOrEqual(hi)
      })

      it('ikhtilat year (if set) is between birth and death', () => {
        if (n.ikhtilat == null) return
        if (n.birth != null) {
          expect(
            n.ikhtilat,
            `${n.name}: ikhtilat ${n.ikhtilat} before birth ${n.birth}`,
          ).toBeGreaterThanOrEqual(n.birth)
        }
        if (n.death != null) {
          expect(
            n.ikhtilat,
            `${n.name}: ikhtilat ${n.ikhtilat} after death ${n.death}`,
          ).toBeLessThanOrEqual(n.death)
        }
      })

      it('critiques array exists (may be empty for mkUnknown style entries)', () => {
        expect(Array.isArray(n.critiques)).toBe(true)
      })

      if (strictSources) {
        it('STRICT: sources cited (F4+ entries)', () => {
          expect(
            n.sources,
            `${n.name} (extras entry) must cite at least one classical source`,
          ).toBeDefined()
          expect(n.sources!.length).toBeGreaterThanOrEqual(1)
        })

        it('STRICT: gradeText is recognized in GRADE_MAP', () => {
          // Si el gradeText no está en GRADE_MAP, gradeValue debe ser explícitamente justificable
          // (no podemos validar 'justificable' automáticamente; al menos exigimos un texto no vacío).
          expect(n.gradeText.trim().length).toBeGreaterThan(0)
          if (!(n.gradeText in GRADE_MAP)) {
            // Permitimos texto libre si critiques contienen al menos una opinión de scholar conocido
            const hasScholarOpinion = n.critiques.some((c) => c.scholar && c.scholar !== '—')
            expect(
              hasScholarOpinion,
              `${n.name} has unrecognized gradeText '${n.gradeText}' and no scholar critiques to justify`,
            ).toBe(true)
          }
        })
      }
    })
  })
}

describe('narrators integrity', () => {
  describeBaseInvariants('NARRATORS_DB_ORIGINAL', NARRATORS_DB_ORIGINAL, false)
  describeBaseInvariants('NARRATORS_DB_EXTRAS', NARRATORS_DB_EXTRAS, true)
})
