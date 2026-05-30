# Narradores — Data Acquisition & Curation Plan

## Estado actual

| | Count | Provenance |
|---|---:|---|
| `db.ts` (NARRATORS_DB_ORIGINAL) | 140 | Port literal de [c:/SONA/js/narrators.js](../../../../SONA/js/narrators.js) — frozen baseline para parity tests |
| `db-extras.ts` (NARRATORS_DB_EXTRAS) | 8 | Hand-curated en F4, cada uno con `sources` citando obras clásicas |
| **Total** | **148** | |

**Target del plan**: 500-1000 narradores totales, idealmente con `sources` populated en ≥95% de entries.

## Bloqueador

Sin acceso a un corpus estructurado de fuentes clásicas, la hand-curation es el camino — y es lineal. Reaching 500+ por hand-curation pura toma del orden de **10-15 sesiones de ~30 narradores cada una** (~1-2 semanas full-time de un dev + estudiante de حديث).

## Opciones para acelerar (en orden de preferencia)

### Opción A — Corpus de الشاملة (recomendada)
La مكتبة الشاملة contiene تقريب التهذيب / الكاشف / تهذيب التهذيب en formato texto. Si se exporta el texto plano:
1. `scripts/ingest-narrators/parse-taqrib.mts` — regex calibrado al estilo de ابن حجر extrae entries:
   ```
   نَّن — حدد الترجمة بـ "أحد" / "ابن" / "أبو" inicial + comma + descripción
   ```
2. `merge-sources.mts` — fusiona critiques de Kashif/Jarh/Mizan/Tahdhib por nombre normalizado.
3. `enrich-relations.mts` — extrae teachers/students del segundo párrafo de Tahdhib.
4. `validate.mts` — corre el integrity test sobre todo el output.

**Requiere**: que el usuario provea un dump de la الشاملة (~50-100 MB texto plano).

### Opción B — Scraping estructurado de dorar.net
[dorar.net](https://dorar.net/hadith/sharh) tiene base de datos de narradores con campos estructurados (الكنية، الطبقة، تاريخ الوفاة، أقوال أئمة الجرح). Si esto es legal/aceptable:
1. Scraping script (Playwright o cheerio) sobre ~10,000 páginas → JSON intermedio
2. Mismo pipeline merge/validate

**Riesgos**: legal (depende de ToS), rate limiting, schema changes upstream.

### Opción C — sunnah.com API / public datasets
sunnah.com expone API REST de hadices y algunos public datasets de Islamic-NLP en GitHub/HuggingFace contienen tarjamah data. Inventario y calidad varían.

**Recomendado**: investigación previa al sourcing.

### Opción D — Hand-curation continuada (status quo)
Continuar añadiendo ~30-50 narradores prioritarios por sesión, basados en:
1. Gaps directos del baseline (narradores que aparecen en casos golden que actualmente fallan)
2. Cobertura sistemática de طبقات: completar طبقة por طبقة partiendo de صحابة → ... → طبقة 10
3. Cross-reference con isnads del API hadith (`hadith.gading.dev`) para identificar narradores frecuentes

**Trade-off**: lento pero máxima trazabilidad académica.

## Calidad gates obligatorios (sin importar la opción)

Cada entry nuevo en `db-extras.ts` debe pasar:
- ✅ `narrators-integrity.test.ts` (validators automatizados)
- ✅ `sources` poblado con al menos UNA cita (taqrib/kashif/tahdhib/jarh/mizan/siyar)
- ✅ Revisión manual por estudiante de حديث (sample 50 random per batch — anotado en commit message)

## Schema de cada entry

Ver [../../engine/types.ts](../../engine/types.ts) → `NarratorRecord`. Campos nuevos en F4:
- `aliases?: string[]` — el matcher los usa para resolución exacta antes de fuzzy
- `rihla?: string[]` — ciudades visitadas (mejora futuro `meetingProbability` cuando ciudad base difiere)
- `teachingPeriods?: { city; from; to }[]` — período de enseñanza por ciudad
- `contemporaries?: string[]` — معاصرون conocidos (input para detector قلب en F12)
- `sources?: NarratorSource[]` — trazabilidad académica obligatoria para F4+
- `narratorType?: 'sahabi'|'mukhadram'|'tabii'|'atba'|'atba-atba'|'later'` — derivable, útil para queries

## Próximos pasos sugeridos

1. **Decisión del usuario**: ¿corpus الشاملة, scraping, o continuar hand-curation?
2. Si hand-curation: priorizar narradores que aparecen en `real-*` cases del golden dataset que aún fallan.
3. Si corpus: implementar `scripts/ingest-narrators/` pipeline.
4. Sin importar la ruta: cada batch debe re-run `npm run golden:baseline` y registrar delta en `CALIBRATION.md`.
