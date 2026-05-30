<div dir="rtl">

# 🔬 مختبر تحليل أسانيد الأحاديث

> أداة تفاعلية لتقييم إسناد الحديث ومتنه وكشف عِلَله بمعايير المحدّثين الكلاسيكيين في الجرح والتعديل، مبنية بـ React + TypeScript مع تحقُّق صارم من الأنواع واختبارات شاملة.

**Hadith Isnād Analysis Lab** — a React + TypeScript laboratory that scores a hadith chain (إسناد) and text (متن) against the classical methodology of علم الحديث: contemporaneity, narrator reliability, chain continuity, and a suite of عِلَل detectors.

---

## ما هذا؟

يأخذ المختبرُ إسنادًا (سلسلة الرواة) ومتنًا (نصّ الحديث)، فيُحلّلهما عبر محرّك تقييم خماسيّ، ويُخرج:

- **درجةً رقمية** (0–100) و**رتبةً** من رتب الحديث الست.
- **تفصيلًا للتقييم** (breakdown) يُبيّن سبب الحكم — لا حكمًا صندوقيًّا مبهمًا.
- **قائمة العِلَل** المرصودة مرتّبةً بحسب شدّتها (قادح / مؤثّر / محتمَل) مع وصفها وعلاجها.
- **بطاقاتِ الرواة** مع أقوال النقّاد فيهم و**مصادرها الكلاسيكية** (تقريب التهذيب، الكاشف…) ليُمكن للمحقّق الرجوع إلى الكتاب الأصل.
- **تصوّراتٍ بصرية** للسند: سلسلة الرواة، ورادار التقييم، وخطٌّ زمنيّ للطبقات، ومسارٌ جغرافيّ للرحلة.

> ⚠️ **تنبيه منهجيّ**: هذا المختبرُ أداةٌ مُعِينة على التحليل، وليس بديلًا عن نظر المحدّث المتخصّص. الحُكم النهائيّ على الحديث اجتهادٌ علميّ يستند إلى القرائن والمصادر، والأداةُ تُسرّع الفحصَ وتُبرز القرائنَ لا أكثر.

---

## المنهجية

### الأصل: شروط الحديث الصحيح عند ابن الصلاح

عرّف ابنُ الصلاح (ت ٦٤٣هـ) الحديثَ الصحيحَ في «مقدمته» بأنه:

> «الحديثُ المُسنَدُ الذي يتّصلُ إسنادُه بنقلِ العدلِ الضابطِ عن العدلِ الضابطِ إلى منتهاه، ولا يكونُ شاذًّا ولا مُعَلًّا.»

فاستخلص العلماءُ منه **خمسةَ شروطٍ** لا يثبتُ الصحيحُ إلا باجتماعها. ومحرّكُ المختبر يُقابل كلَّ شرطٍ منها بمحاور تقييمه:

| شرط الصحّة (ابن الصلاح) | محور التقييم في المحرّك |
|---|---|
| ١. اتّصالُ السند | احتمال اللقاء/المعاصرة (w1) + سلامةُ الإسناد من الانقطاع (w3) |
| ٢. عدالةُ الرواة | جودةُ الرجال (w2) — شِقُّ العدالة |
| ٣. ضبطُ الرواة | جودةُ الرجال (w2) — شِقُّ الضبط |
| ٤. انتفاءُ الشذوذ | كشف الشذوذ ومخالفة الثقات بمقارنة الروايات |
| ٥. انتفاءُ العلّة القادحة | كاشفات العِلَل الثلاث عشرة |

### نموذج التقييم الخماسيّ

تُجمَع الدرجةُ النهائيةُ من خمسة محاور موزونة (المجموع = ١):

| # | المحور | الوزن الافتراضي | المعنى |
|---|---|---:|---|
| **w1** | احتمالُ اللقاء (المعاصرة) | 0.30 | هل أمكن اللقاءُ بين كلِّ راوٍ وشيخه؟ (التعاصر، تقارب الطبقة، اتّحاد البلد، الرحلة، علاقة شيخ–تلميذ معلومة) |
| **w2** | جودةُ الرجال | 0.30 | متوسّطُ مراتب الرواة موزونًا بقوّة النقّاد (الإمام أحمد، ابن معين، البخاري…) |
| **w3** | سلامةُ الإسناد | 0.15 | خلوُّ السند من الانقطاع والإرسال الخفيّ |
| **w4** | تقييمُ المتن | 0.15 | قرائنُ غرابة المتن أو نكارته |
| **w5** | عواملُ إضافية | 0.10 | صيغةُ الأداء (حدّثنا/سمعت أقوى من عن)، التدليس، الاختلاط… |

> الأوزانُ الافتراضيةُ منقولةٌ حرفيًّا عن النسخة الأصلية (port literal). وثمّة **ملفُّ أوزانٍ مُعايَر تجريبيًّا** (`constants.calibrated.ts`) ناتجٌ عن simulated annealing على مجموعة golden — تفصيلُه في [CALIBRATION.md](CALIBRATION.md) §F5.

### مراتبُ الحديث

يُصنّف المحرّكُ في ستِّ رتب، ولا يكفي بلوغُ الدرجة العدديةِ وحدَه؛ بل تُشترَط معه **أرضيّاتٌ** (floors) في جودة الرجال واحتمال اللقاء حتى لا يُرفَع إسنادٌ منقطعٌ بمجرّد ارتفاع رقمه:

**صحيح · حسن · حسن لغيره · ضعيف · ضعيف جدًّا · موضوع**

### كشفُ العِلَل (١٣ نوعًا)

تُرتَّب العِلَلُ بحسب شدّتها كما في اصطلاح أهل العلم:

- **قادحة (sev 3)** — تُسقِط الاحتجاج: الانقطاع، الانقطاع الخفيّ/الإرسال، الضعف الشديد، **الشذوذ**، **مخالفة الثقات (المنكر)**.
- **مؤثّرة (sev 2)** — تُضعِف الرتبة: التدليس بالعنعنة، الاختلاط، **القلب** (انقلابُ الشيخ والتلميذ).
- **محتمَلة (sev 1)** — قرينةٌ تستوجب النظر: الجهالة، غرابةُ المتن، **التصحيف** (التباسُ الإعجام)، **الإدراج** (عبارةٌ مُقحَمة).

> الأنواعُ الخمسةُ المُبرَزة (الشذوذ، مخالفة الثقات، القلب، التصحيف، الإدراج) كاشفاتٌ **مُضافة** فوق السبعة الأصلية، تقريبًا لمنهج علم العِلل الحقيقيّ. تفصيلُ خوارزمياتها في [CALIBRATION.md](CALIBRATION.md) §F12 و§F14.

### المتابعاتُ والشواهدُ والشذوذ

عند توفُّر **طرقٍ متعدّدة** للحديث نفسه، يُجري المحرّك تحليلًا مزدوجًا:

- **التقوية** (`analyzeMultiChain`): إذا تطابقت متونُ الطرق وتقاربت، تُرفَع الرتبةُ بـ«المتابعات/الشواهد» (قد يرتقي الضعيفُ إلى حسنٍ لغيره) — تطبيقٌ لقاعدة *«يُقوّي بعضُه بعضًا»*.
- **الإعلال** (`analyzeVariants`): إذا خالفت روايةُ ثقةٍ ما عليه الجماعةُ الأوثقُ أو الأكثر، حُكِم على روايته بـ**الشذوذ**؛ وإن كان دونهم فبـ**مخالفة الثقات** — تطبيقٌ لقاعدة ترجيح *«المحفوظ»* على *«الشاذّ»*.

### قاعدةُ بيانات الرواة

تضمُّ القاعدةُ نحوَ **٣٣٥٣ راويًا** بثلاث طبقاتٍ من المصادر:

- **١٠٥** راويًا منقولين حرفيًّا عن النسخة الأصلية (قاعدةُ المقارنة المُجمَّدة — parity).
- **٨** رواةٍ مُحقَّقين يدويًّا مع توثيق مصادرهم.
- **٣٢٤٠** راويًا مُستخرَجين آليًّا من **تقريب التهذيب** (مُجزَّأة على عشر طبقات).

ويُظهِر المختبرُ لكلِّ راوٍ **مصدرَه** (الكتاب + رقم الترجمة) ليكون الحكمُ قابلًا للتدقيق الأكاديميّ.

### حدودُ المنهج (إقرارٌ بالقصور)

أمانةً علمية، هذه قيودٌ معروفةٌ لم تُحَلّ بعد:

- رواةُ تقريب التهذيب مُستخرَجون عبر **OCR**، فقد يقعُ في بعض الأسماء تصحيفٌ يسير؛ ولم تُستخرَج لهم بعدُ علاقاتُ الشيوخ والتلاميذ (الكتابُ مختصرٌ، وذلك يحتاج «تهذيب التهذيب»).
- كاشفا **التصحيف** و**مخالفة الثقات (الجزئيّ)** تقريبيّان: التصحيفُ يرصدُ ما هو في القاعدة فقط، والمخالفةُ الجزئية تُستنبَط من الطبقة لا من روايةٍ مُعارِضة فعلية.
- مصدرُ **الطرق المتعدّدة** يُزوَّد يدويًّا أو من مجموعةٍ مُختارة (corpus مُنتقى)؛ أمّا فهرسةُ المتون من واجهة API حيّة فلم تُعتمَد لعدم وثوقية البحث النصّيّ هناك. محرّكُ المقارنة نفسُه كاملٌ وصحيح.
- **الاضطراب** (تعارضُ الروايات دون مُرجِّح) يُلاحَظ ولا يُصنَّف بعد.
- لا توجدُ طبقةُ ذكاءٍ اصطناعيّ في هذه النسخة (أُزيلت لحين توفير backend آمن).

### المصادرُ المعتمَدة

- **مقدمة ابن الصلاح في علوم الحديث** — أبو عمرو ابن الصلاح (ت ٦٤٣هـ): تعريفُ الصحيح وشروطُه وأنواعُ العِلل.
- **نزهة النظر شرح نخبة الفِكَر** — الحافظ ابن حجر العسقلاني: مراتبُ الجرح والتعديل وأقسامُ التدليس.
- **تيسير مصطلح الحديث** — د. محمود الطحّان: التأصيلُ الاصطلاحيّ للمتابعات والشواهد والشاذّ والمنكر.
- **تقريب التهذيب** — ابن حجر: العمودُ الفقريّ لقاعدة الرواة.
- **الكاشف** و**ميزان الاعتدال** — الذهبي.
- **الجرح والتعديل** — ابن أبي حاتم الرازي.

</div>

---

## Stack técnico

| Capa | Tecnología |
|---|---|
| Build | **Vite 8** (rolldown) + **TypeScript 6** (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`) |
| UI | **React 19** + CSS Modules (RTL con propiedades lógicas; sin Tailwind para preservar la paleta calibrada) |
| Estado | **Zustand 5** (+ `persist`) · **TanStack Query 5** (API de hadith) · **React Router 7** |
| Tests | **Vitest 4** (jsdom) · **Playwright** (e2e + `@axe-core/playwright`) · **MSW 2** (mocks de red) |
| Calidad | ESLint 10 + `typescript-eslint` + Prettier + Husky/lint-staged |

**Node ≥ 22** (probado en 24.15; Vite 8 + rolldown requieren APIs de `node:util`/`node:crypto` ausentes en versiones anteriores).

### Frontera engine puro ↔ UI

El **motor** (`src/engine/`) no tiene **ninguna** dependencia de React, DOM o `window`: solo funciones puras y la clase `Engine` (estado inmutable inyectado por constructor). La UI consume exclusivamente la superficie pública [`src/engine/index.ts`](src/engine/index.ts). Si un test del motor necesitara un mock de browser, el código estaría mal ubicado.

---

## Arranque rápido

```bash
npm install
npm run dev          # Vite dev server → http://localhost:5173
```

### Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (HMR) |
| `npm run build` | `tsc -b` + build de producción a `dist/` |
| `npm run preview` | Sirve el build de producción (puerto 4173) |
| `npm run typecheck` | `tsc -b --noEmit` |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` / `format:check` | Prettier |
| `npm run test` / `test:run` / `test:coverage` | Vitest (watch / una vez / con cobertura) |
| `npm run e2e` | Playwright (flows + auditoría axe) — requiere `e2e:install` la primera vez |
| `npm run parity:generate` | Regenera el snapshot de paridad del motor JS legacy |
| `npm run golden:baseline` | Recalcula métricas del golden dataset → actualiza `CALIBRATION.md` |
| `npm run db:ingest:taqrib` | Pipeline de ingestión de narradores desde تقريب التهذيب |
| `npm run calibrate` | Simulated annealing de pesos/umbrales → `constants.calibrated.ts` |

---

## Estructura

```
src/
  engine/            Lógica pura (cero React). index.ts = API pública
    matching/        normName, jaroWinkler, bestNarratorMatch, ALIASES
    scoring/         Engine, meetingProbability, verbScore, geometry
    illal/           13 detectores de عِلَل (+ rasmSkeleton para تصحيف)
    parser/          parseIsnad, splitIsnadMatn, analyzeMatn
    multichain.ts    متابعات/شواهد   ·   variants.ts  شذوذ/مخالفة الثقات
  data/
    narrators/       db (105 frozen) + db-extras (8) + taqrib/ (3.240, sharded)
    golden/          hadiths.json (corpus etiquetado) + variants curados
    education/       glossary · criteria · caseStudies
    quiz/            questions (10, modo estático)
  features/          measure · chain · narrators · illal · quiz · education · api
  shared/            components (Gauge, Modal…) · api (hadith client) · hooks
  store/             analysisStore (zustand+persist) · uiStore
  app/               App · Layout · routes
scripts/             parity-snapshot · ingest-narrators · calibrate · golden-baseline
tests/               engine · features · components · golden · ingest · e2e
```

---

## Tests y gates de calidad

Estado actual (Node 24.15):

| Gate | Resultado |
|---|---|
| `npm run typecheck` | ✅ limpio |
| `npm run lint` | ✅ limpio |
| `npm run test:run` | ✅ **3.869 / 3.869** (22 archivos) |
| `npm run e2e` | ✅ **13 / 13** (5 flows + 8 axe a11y) |
| **Paridad motor JS → TS** | ✅ **2.638 / 2.638** (tolerancia ±0.01) |
| Lighthouse (desktop, `/measure`) | Performance **98** · Accessibility **100** · Best Practices **100** · SEO **100** |
| Bundle | ~**226 KB** gzip (< 500 KB objetivo) |

- **Paridad (no negociable)**: [`tests/engine/parity.test.ts`](tests/engine/parity.test.ts) compara el motor TS contra un snapshot bit-a-bit del JS original. Cualquier divergencia rompe el build. Los detectores nuevos (F12/F14) viven en `detectIllalExtended` para no tocar el `detectIllal` congelado.
- **Golden dataset**: [`tests/golden/dataset.test.ts`](tests/golden/dataset.test.ts) valida clasificación y عِلَل esperadas contra hadices etiquetados de fuentes fiables.
- **Accesibilidad**: [`tests/e2e/a11y.spec.ts`](tests/e2e/a11y.spec.ts) exige 0 violaciones critical/serious (axe-core, WCAG 2.1 A/AA) en las 6 rutas + dashboard poblado + modal abierto.

---

## Documentación complementaria

- **[CALIBRATION.md](CALIBRATION.md)** — bitácora científica: baseline, cada delta de heurística justificado, calibración por annealing, auditoría de accesibilidad y contraste (F16).
- **[CHANGELOG.md](CHANGELOG.md)** — evolución metodológica por fases (cobertura de عِلَل, expansión de la DB, calibración).
- **[src/data/narrators/README.md](src/data/narrators/README.md)** — procedencia y pipeline de la base de rauwā.
- **[scripts/ingest-narrators/README.md](scripts/ingest-narrators/README.md)** — detalle del parser de تقريب التهذيب.

---

## Créditos

Migración rigurosa de un laboratorio vanilla-JS a React + TypeScript, cerrando gaps de ingeniería (tipos, tests, modularidad, a11y) y de metodología (DB ampliada desde fuentes clásicas, calibración empírica, nuevos detectores de عِلَل). La jerarquía científica de علماء الحديث se respeta en cada decisión de diseño. **بإذن الله.**
