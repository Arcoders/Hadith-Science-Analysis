# Pipeline de ingestión — تقريب التهذيب → DB sharded

Convierte un export de الشاملة de **تقريب التهذيب لابن حجر العسقلاني** (~8,827 entradas) en archivos TypeScript tipados, sharded por طبقة, listos para entrar en producción a través de `src/data/narrators/index.ts`.

## Quickstart

```bash
# 1. Drop the corpus file
cp <wherever>/taqrib-tahdhib.txt data/raw/

# 2. Run the pipeline
npm run db:ingest:taqrib

# 3. Measure the impact
npm run golden:baseline
```

## Architecture

```
                                                                           ┌────────────────────┐
data/raw/taqrib-tahdhib.txt  ──►  parse.mts  ──►  IntermediateRecord[]  ──►│ validate.mts       │
                                                                           │  ├ valid → emit.mts │  ──► src/data/narrators/taqrib/layer-{N}.ts
                                                                           │  ├ review → report  │
                                                                           │  └ rejected → report│
                                                                           └────────────────────┘
                                                                                                 ╲
                                                                                  data/intermediate/taqrib-report.json
                                                                                  (gitignored, contiene samples para review)
```

## Files

| File | Responsibility |
|---|---|
| [helpers.mts](helpers.mts) | normalización de dígitos árabe-índicos, BOM, page markers de الشاملة |
| [extract.mts](extract.mts) | extractores por campo: `extractLayer`, `extractDeathYear`, `extractCity`, `extractGradeText`, etc. + `parseArabicYearWords` |
| [parse.mts](parse.mts) | segmentación de entries (multi-heurística) + assembly de `IntermediateRecord` |
| [validate.mts](validate.mts) | clasificación valid/review/rejected con razones |
| [emit.mts](emit.mts) | TypeScript writer sharded por طبقة (layer-{N}.ts + barrel index.ts) |
| [run.mts](run.mts) | orquestador end-to-end + report |

## Field extraction strategy

Para cada ترجمة, los extractores buscan patrones canónicos de Taqrīb:

| Campo | Heurística | Ejemplo |
|---|---|---|
| `name` | Quitar prefijo numérico `NN - ` + texto hasta primera coma | `3328 - عبد الله بن الزبير، أبو بكر` → `عبد الله بن الزبير` |
| `layer` | Ordinales árabes (`من السادسة` → 6) o nombre (`صحابي` → 1, `كبار التابعين` → 2) | |
| `death` | `مات سنة \d+` o `مات.*سنة <words>` (parseArabicYearWords) | `مات سنة تسع عشرة ومائتين` → 219 |
| `birth` | `ولد سنة \d+` | |
| `city` | Match de nisbah contra `NISBAH_TO_CITY` (`المكي` → مكة, `الكوفي` → الكوفة, etc.) | |
| `gradeText` | First match contra `GRADE_PHRASES` (lista ordenada por especificidad: `ثقة حافظ` antes que `ثقة`) | `ثقة حافظ فقيه` → `ثقة حافظ` |
| `aliases` | كنى detectadas (`أبو X`, `أم X`) en el texto del entry | |
| `mudallis`, `tadlisLevel`, `ikhtilat`, `teachers`, `students` | **NO se extraen de Taqrīb** — son sucintos. Requieren `tahdhib-tahdhib.txt` (futuro pipeline opcional). Auto-set a defaults. |

## Validation rules

Un entry es **rejected** (no se emite) si:
- `name` faltante (ininterpretable)
- `layer` fuera de [1, 10]
- `birth > death` (contradicción)

Un entry es **review** (no se emite, pero se reporta para spot-check manual) si:
- `layer` faltante
- `gradeText` faltante o no reconocido en `GRADE_MAP`
- `death` fuera de la ventana esperada por su طبقة (±15 años de holgura)

Un entry es **valid** (se emite) si pasa todas las validaciones.

## Output

### `src/data/narrators/taqrib/layer-{1..10}.ts`
Cada uno exporta `TAQRIB_LAYER_N: NarratorRecord[]`. Auto-generados con header `Do NOT edit by hand`. Sharded por طبقة para diff-ability y IDE performance.

### `src/data/narrators/taqrib/index.ts`
Barrel que re-exporta cada `TAQRIB_LAYER_N` + concatenación `NARRATORS_DB_TAQRIB`. Lo consume `src/data/narrators/index.ts` para construir `NARRATORS_DB` total.

### `data/intermediate/taqrib-report.json`
Gitignored. Contiene:
- Totales (parsed / valid / review / rejected)
- `review_sample`: hasta 50 entries flagged con sus issues
- `rejected_sample`: hasta 50 entries rechazados con razones

## Calidad gates

El orchestador FAIL (exit 1) si:
- `data/raw/taqrib-tahdhib.txt` no existe
- Se parsearon 0 entries (probable corpus malformed → muestra primeros 800 chars del preprocessor)
- Tasa de rejected > 30% (probable format mismatch)

## Tests

Los tests unitarios viven en [tests/ingest/](../../tests/ingest/) y operan sobre un mock fixture estilo الشاملة con 11 entries. Pasan en aislamiento del corpus real:

```bash
npm run test:run -- tests/ingest
```

Esto garantiza que cambios al pipeline no rompen el parsing antes de re-ingestar.

## Extending: añadir nuevas fuentes

Si en el futuro se ingesta `kashif.txt` / `tahdhib-tahdhib.txt`:

1. Crea `parse-kashif.mts` similar a `parse.mts` con sus propios extractores (formato de الكاشف difiere de Taqrīb).
2. En el orchestador, después de `parseTaqrib`, ejecuta `parseKashif` y haz merge por نموذج normalizado de nombre.
3. Para Tahdhīb específicamente (que tiene teachers/students en su segundo párrafo), añade `enrich-relations.mts` que populate los arrays correspondientes en cada `NarratorRecord`.
4. Actualiza el campo `sources` de cada record para listar TODAS las obras donde apareció.

## Troubleshooting

| Síntoma | Causa probable | Fix |
|---|---|---|
| "parsed 0 entries" | Format mismatch: el corpus no usa el delimitador `NN - ` ni bloques separados por blank line | Verifica con el diagnostic output (primeros 800 chars). Ajusta `segmentEntries` en [parse.mts](parse.mts) |
| Alta tasa de "review" por gradeText desconocido | El corpus usa frases que no están en `GRADE_PHRASES` | Añade las frases a `GRADE_PHRASES` en [extract.mts](extract.mts) en orden de especificidad |
| Death year null en muchos entries | Years en word-form no cubiertos por `parseArabicYearWords` | Extiende `ARABIC_WORD_NUMS`/`ARABIC_TENS`/`ARABIC_HUNDREDS` |
| Layer null pero el entry sí lo menciona | Forma no reconocida ("من كبار الطبقة السادسة"? etc.) | Añade variante en `ORDINAL_TO_LAYER` o como regla en `NAMED_LAYER` |
