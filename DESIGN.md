# Design System — SaaS (Linear/Stripe style)

A modern, neutral, premium dashboard UI: slate surfaces + a single indigo accent.
Two themes (light/dark). RTL Arabic content. No ornamental/cultural/decorative
styling — clarity and hierarchy first. Read this before adding UI.

## Principles

1. **Neutral by default, color for meaning.** Slate surfaces and ink text; the
   indigo **accent** marks interactive/active state; saturated color only encodes
   a hadith grade or status (success/warn/danger/info).
2. **Flat & crisp.** 1px borders, subtle shadows (`--shadow-sm/md`), restrained
   radii. No gradients, no textures, no ornaments, no emoji chrome.
3. **Hierarchy & spacing.** Consistent 4/8 spacing scale; section headers
   (title + optional description + action); KPIs → content → details.
4. **One sans + a mono.** Cairo for everything UI; IBM Plex Mono (tabular) for
   figures (scores, %, counts, dates).

## Layout (`src/app/`)

`Layout` = **Topbar** + slim **AppNav** (primary nav, right in RTL) + routed
`main` + contextual **InputRail** (analysis tools, left in RTL) + **CommandPalette**.
On ≤1024px the nav and rail become **drawers** (toggled from the topbar).
- `Topbar` — brand · search/⌘K trigger · `ThemeToggle` · «+ جديد».
- `AppNav` — `NAV_ITEMS` (navItems.ts), lucide icons + Arabic labels, `aria-current`.
- `InputRail` — `ManualAnalysisForm`/`ApiPanel`/`NarratorSearch`/`WeightsSliders`
  (+ `HistoryPanel` «السجل الأخير» on /measure). Shown on `/overview` & `/measure`.
- `CommandPalette` — ⌘K/Ctrl+K; navigation + quick actions; mounted only while open.

## Pages

- `/overview` (default landing) — `OverviewPage`: KPI **StatCard**s, grade
  distribution, an advanced **DataTable** (sort/filter/search) of recent
  analyses, quick actions, and an **EmptyState**.
- `/measure` (القياس) results, `/chain`, `/narrators`, `/illal`, `/quiz`, `/education`.

## Tokens (`src/styles/globals.css`)

Three layers — **only reference semantic/legacy tokens in components**, never hex.

- **Palette (per theme):** `--paper` (app bg), `--paper-raised` (cards),
  `--paper-sunken` (inputs); `--ink`/`--ink-soft`/`--ink-muted`;
  `--rule`/`--rule-strong`; `--accent` (indigo) + `--accent-soft`/`--accent-tint`/
  `--on-accent` (text on an accent fill); `--accent-2`; grades
  `--grade-sahih|hasan|daif|mawdu` (vivid — for **fills/borders/dots/SVG**) and
  their **text** variants `--ok-fg|--warn-fg|--bad-fg|--info-fg` (darker on light,
  bright on dark — for **colored text** so small labels clear WCAG AA);
  `--viz-*`; `--shadow-sm/md`, `--scrim`.
- **Scales:** `--space-1..8`, `--text-xs..3xl`, `--radius-sm|md|lg|pill`, motion
  `--ease`/`--dur-1|2`, fonts `--font-sans`/`--font-mono`; layout `--nav-w`,
  `--rail-w`, `--topbar-h`. (`--font-naskh`/`--font-ruqaa` are legacy aliases → Cairo.)
- **Legacy map:** old names (`--bg`,`--text`,`--ok`,…) alias the palette → the
  whole app reskins from the token layer. `format.ts` returns semantic class
  names (`ok/warn/bad/info`); never return hex from logic.

## Primitives

- `src/shared/ui/`: `Button` (variant primary/ghost/danger, size, leftIcon),
  `Badge`, `StatCard`, `DataTable<T>` (sortable, `aria-sort`, clickable rows),
  `EmptyState`, `SectionHeading` (title + description + action), `ThemeToggle`.
- `src/shared/components/`: `Gauge` (clean score ring, `role="meter"`),
  `ClassifyBadge` (الحُكم), `Modal`, tables, viz. Icons: **lucide-react**.

## SVG visualizations (`src/features/chain/`)

Geometry frozen (viewBox / coords — covered by tests). Colors from
`chainColors.ts` as CSS-var references (grade/accent/`--viz-*`); tints via
`fill-opacity`/`color-mix` (never hex-append). Fonts: Cairo + Plex Mono.

## Performance & a11y

- Routes code-split (`React.lazy` + Suspense). Self-hosted fonts (Cairo + mono).
  `prefers-reduced-motion`. Print = clean one-page report.
- **Contrast AA in both themes.** Preserve a11y hooks (do not regress):
  `role="meter"`+`aria-label="الدرجة"` (Gauge), `role="dialog"`+focus-trap (Modal),
  `role="listbox/option"` (NarratorSearch), nav links keep Arabic labels,
  `aria-current` on active nav, `aria-sort` on sortable headers.

## Do / Don't

- ✅ Reference tokens; lucide icons; `Button`/`Badge`/`DataTable`/`StatCard`/`EmptyState`.
- ✅ For **colored text** (pills, badges, status, `.score-*`, inline `.ok/.warn/.bad/.info`)
  use the `-fg` variants; keep the vivid base grades for fills/borders/dots/SVG.
  White text on an accent fill → `var(--on-accent)` (theme-aware, AA in both themes).
- ❌ Hardcode hex; gradients/ornaments/emoji chrome; change SVG geometry; return
  hex from `format.ts`/`chainColors.ts`; use a vivid base grade as small text
  (fails AA on tints — use `-fg`); name new buttons with substrings that collide
  with e2e selectors (`تحليل`/`ذهبي`/`تحميل`/`حلّل الطرق`).
