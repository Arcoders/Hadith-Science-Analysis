# Changelog — مختبر تحليل الأسانيد

Bitácora de la migración vanilla-JS → React + TypeScript, con énfasis en la **evolución metodológica** (cierre de gaps de علم الحديث). Para el detalle cuantitativo de cada calibración, ver [CALIBRATION.md](CALIBRATION.md). El formato sigue el espíritu de [Keep a Changelog](https://keepachangelog.com); las versiones internas son las fases del plan (F0–F17).

---

## [1.0.0] — 2026-05-30 — Release inicial

Primer corte release-ready: motor portado con paridad bit-a-bit, DB ampliada desde fuentes clásicas, 13 detectores de عِلَل, calibración empírica, UI completa en 6 tabs, y gates verdes (typecheck + lint + 3.869 unit + 13 e2e + Lighthouse Perf 98 / A11y 100).

### Hitos de ingeniería

| Métrica | Inicio (JS legacy) | 1.0.0 |
|---|---|---|
| Tipos | ninguno | TS 6 strict (+ 4 flags estrictos extra) |
| Tests | 0 | **3.869 unit + 13 e2e** |
| Paridad motor | — | **2.638 / 2.638** (±0.01) |
| DB de rauwā | ~105 | **3.353** (con `sources` citables) |
| Detectores de عِلَل | 7 | **13** |
| Accesibilidad | sin ARIA | axe 0 violaciones · Lighthouse A11y **100** |

---

### Metodología — qué se añadió por fase

#### F2 · Port literal del motor (paridad como gate)
- Traducción a TS de `normName`/`unifyArabicLetters`/`stripTashkeel`, `jaroWinkler`, `bestNarratorMatch` (7 pasos, umbral 0.52), `computeWeightedGrade` (jerarquía de نقّاد), `meetingProbability`, `verbScore`, `parseIsnad` — **sin retoque de lógica**.
- Gate no negociable: `parity.test.ts` compara contra un snapshot del motor JS original. 2.638/2.638 desde entonces, invariante a toda fase posterior.

#### F3 · Golden dataset + baseline
- Corpus etiquetado (`hadiths.json`) con rango de score y عِلَل esperadas por hadiz, de fuentes fiables (الصحيحان، حكم الترمذي، موضوعات ابن الجوزي).
- Baseline registrado en CALIBRATION.md (grade-match 18.2%, illal-recall 68.8%) — punto de partida honesto, condicionado por DB pequeña y heurísticas a-ojo.

#### F4 / F4b · Expansión de la base de rauwā (105 → 3.353)
- Esquema enriquecido: `aliases`, `rihla`, `teachingPeriods`, `contemporaries`, `sources`, `narratorType`.
- DB partida en `ORIGINAL` (105, congelada para paridad) + `EXTRAS` (8 curados) + `TAQRIB` (3.240).
- Pipeline `ingest-narrators/` sobre تقريب التهذيب (OCR de dominio público): parse → validate → emit sharded por طبقة. Validadores: `birth ≤ death`, طبقة coherente con وفاة, `gradeValue` consistente con `gradeText`.
- **Trazabilidad académica**: cada راوٍ muestra `source.work + entry` para auditar contra el libro.
- Resultado medible: illal-recall 43.8% → **68.8%** (+25 pp); cadenas imposibles (البخاري→ابن مسعود) ahora detectadas 2/2.

#### F5 · Calibración empírica (simulated annealing)
- `Engine` acepta un `CalibrationProfile` (pesos + umbrales) inyectado — los singletons y solvers barren el espacio sin mutar estado global.
- Annealing (800 iter) sobre 10 dimensiones con **restricción dura no negociable**: 0 موضوع clasificado ≥ حسن لغيره. Split train/holdout (seed fija) para medir overfitting.
- Resultado: weighted-F1 train **+108%**, holdout **+120%**, 0 violaciones en ambos. Hallazgo metodológico: el solver eleva w1 (احتمال اللقاء) a 0.50 — la معاصرة es la señal más discriminante صحيح↔موضوع.
- El perfil calibrado **no** se adopta como default (paridad): vive en `constants.calibrated.ts`.

#### F12 · Detectores de عِلَل sin corpus (7 → 11)
- **قلب** — انقلاب شيخ↔تلميذ: si la relación inversa es conocida (`teachers[]`/`students[]`) y la directa no.
- **تصحيف** — التباس بالإعجام: nuevo `rasmSkeleton` que mapea letras confusables al mismo esqueleto (ب ت ث ن ي → ٮ …); flag si otro راوٍ comparte rasm pero distinto اسم.
- **إدراج** — عبارة مُقحَمة mid-matn (marcadores `يعني`/`أي:`/`قال أبو…`); fronteras por espacio/علامة (el `\b` no aplica al árabe).
- **مخالفة الثقات (parcial)** — راوٍ ليّن flanqueado por ثقتين (proxy posicional honesto hasta F14).
- Parity-safe: viven en `detectIllalExtended`; `detectIllal` queda congelado.

#### F13 · المتابعات والشواهد (تقوية)
- `analyzeMultiChain(chains, matn)`: agrupa طرق por similitud de متن (`matnJaccard`), elige la طريق primaria, y aplica `corroborationBonus` (0–0.15). Puede elevar ضعيف → حسن لغيره (no eleva ضعيف جدًّا/موضوع). Aplicación de «يُقوّي بعضُه بعضًا».

#### F14 · الشذوذ ومخالفة الثقات (إعلال — 11 → 13)
- `analyzeVariants(engine, inputs)`: el dual de F13. Clustering por متن, identifica **المحفوظ** (el عنقود más numeroso; desempate por أوثق رجالًا), y marca las طرق dominadas: ثقة que contradice → **شذوذ**; دون الثقات → **مخالفة الثقات/منكر** (ambos قادح sev 3).
- Distinción real frente al proxy de F12: compara متون de روايات efectivas aplicando ترجيح الجماعة/الأوثق — la base de علم العِلل.
- Corpus curado (`variants.ts`) con casos تعليميّة de شذوذ verificados por test.

#### F16 · Accesibilidad + RTL + performance
- axe-core sobre las 6 rutas + estados dinámicos: **0 violaciones** critical/serious (WCAG 2.1 A/AA).
- Fix crítico: `role="meter"` del gauge exige `aria-valuenow` siempre.
- `:focus-visible` de alto contraste, skip-link RTL, cierre de un `aria-required-children` latente en la búsqueda.
- Auditoría de contraste documentada (texto ≥ 4.9:1; gradiente de marca conservado, reportado como `incomplete`).
- Lighthouse desktop: Performance 98 · Accessibility 100 · Best Practices 100 · SEO 100. Bundle 226 KB gzip.

#### F17 · Documentación release-ready
- README con metodología en árabe (شروط ابن الصلاح, نموذج التقييم الخماسي, العِلَل, المصادر) + secciones técnicas.
- Este CHANGELOG metodológico + resumen ejecutivo en CALIBRATION.md.

---

### Funcionalidad (UI)

- **F6** UI base: routing (6 tabs), Layout RTL, tema dark portado a CSS Modules.
- **F7** `measure`: gauge, KPIs, sliders de pesos (renormalización a suma=1), historial con persistencia (Zustand + localStorage).
- **F8** `chain`: 4 visualizaciones SVG (cadena de isnad, radar, línea temporal de طبقات, ruta geográfica) con geometría portada literal.
- **F9** `narrators` (búsqueda + modal accesible con focus trap) + `illal` (panel ordenado por severidad).
- **F10** API de hadith (TanStack Query + caché; MSW para tests).
- **F11** `quiz` estático (10 preguntas) + `education` (glosario, criterios, estudios de caso).
- **F15** E2E (Playwright): 5 flujos críticos (golden, cadena rota, multi-طريق, fetch API mock, persistencia).

### Eliminado del MVP

- **Capa de IA** (`ai.js`): retirada hasta disponer de un backend proxy con autenticación. El quiz funciona solo en modo estático.

---

[1.0.0]: #100--2026-05-30--release-inicial
