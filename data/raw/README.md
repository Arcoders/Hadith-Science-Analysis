# Raw corpus — drop point for source texts

This directory is where you place text exports from الشاملة or other primary sources. The ingestion pipeline at [scripts/ingest-narrators/](../../scripts/ingest-narrators/) consumes from here.

## File naming convention

| Filename | Source | Required by | Status |
|---|---|---|---|
| `taqrib-tahdhib.txt` | تقريب التهذيب لابن حجر | `parse-taqrib` | **REQUIRED for F4b** |
| `kashif.txt` | الكاشف للذهبي | `merge-sources` (optional) | Optional |
| `tahdhib-tahdhib.txt` | تهذيب التهذيب لابن حجر | `enrich-relations` (optional) | Optional |
| `jarh-tadil.txt` | الجرح والتعديل لابن أبي حاتم | `merge-sources` (optional) | Optional |
| `mizan-itidal.txt` | ميزان الاعتدال للذهبي | `merge-sources` (weak narrators) | Optional |
| `siyar.txt` | سير أعلام النبلاء للذهبي | extra context | Optional |

## Expected encoding & format

- **Encoding**: UTF-8 (no BOM preferred, but pipeline strips BOM if present).
- **Line endings**: any (`\r\n` / `\n`); pipeline normalizes.
- **Content**: plain text from الشاملة export. Page markers like `[ص ١٢٣]`, `(ج 1 ص 200)`, footnote markers `(١)`, `[١]` are stripped by the parser.
- **Entry format** (تقريب التهذيب canonical pattern):
  ```
  3328 - عبد الله بن الزبير بن عيسى ... القرشي الأسدي، أبو بكر الحميدي المكي،
  نزيل مكة، ثقة حافظ فقيه، أجل أصحاب ابن عيينة، من العاشرة،
  مات سنة تسع عشرة، وقيل بعدها، خ م د ت س ق.
  ```
  Each entry is delimited by:
  - A leading numeric ID (Western or Arabic-Indic digits) followed by " - " or " — "
  - OR a blank line between entries
  - OR a heading like `[ترجمة 3328]` or `(3328)`

  The parser is forgiving and tries multiple heuristics — see [scripts/ingest-narrators/parse-taqrib.mts](../../scripts/ingest-narrators/parse-taqrib.mts).

## Git policy

Files in this directory are **gitignored** by default (see [../../.gitignore](../../.gitignore)) because الشاملة exports can be hundreds of MB. The processed output lives in `src/data/narrators/taqrib/` (committed). The intermediate JSON in `data/intermediate/` is also gitignored.

If you want to commit the raw input (e.g., for reproducibility on a shared corpus), add a specific filename exception to `.gitignore`.

## Running the pipeline

```bash
# 1. Drop the file
cp <wherever>/taqrib-tahdhib.txt data/raw/

# 2. Run full pipeline (parse → validate → emit TS)
npm run db:ingest:taqrib

# 3. Re-run baseline to see DB expansion impact
npm run golden:baseline
```

The output is sharded under `src/data/narrators/taqrib/layer-{N}.ts` and re-exported through `src/data/narrators/index.ts`, joining the existing `ORIGINAL + EXTRAS`.
