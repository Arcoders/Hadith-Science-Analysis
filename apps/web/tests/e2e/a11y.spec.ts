/**
 * F16 — Accessibility audit (axe-core) over the 6 routes + dynamic states
 * (populated dashboard, open راوٍ modal).
 *
 * Plan gate: «0 critical violations». Here we tighten to 0 violations of
 * critical|serious impact under WCAG 2.1 A/AA. moderate/minor violations are
 * printed as a warning but do not break the build (decision documented in
 * CALIBRATION.md §F16).
 *
 * Note on contrast: the `.btn`/`active tab` buttons use a `linear-gradient`
 * with no solid background-color; axe cannot compute their contrast and reports
 * them as `incomplete` (not `violations`). The real contrast is verified
 * separately in CALIBRATION.md §F16.
 */
import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import type { Result } from 'axe-core'

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

function summarize(violations: Result[]): string {
  return violations
    .map(
      (v) =>
        `  [${v.impact ?? '?'}] ${v.id}: ${v.help} (${v.nodes.length} nodo/s)\n` +
        v.nodes
          .slice(0, 3)
          .map((n) => `      → ${n.target.join(' ')}`)
          .join('\n'),
    )
    .join('\n')
}

async function audit(page: Page, context?: { include?: string }) {
  let builder = new AxeBuilder({ page }).withTags(WCAG)
  if (context?.include) builder = builder.include(context.include)
  const { violations } = await builder.analyze()
  const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  const minor = violations.filter((v) => v.impact !== 'critical' && v.impact !== 'serious')
  if (minor.length)
    console.warn(`⚠️  ${minor.length} violación(es) menor(es):\n${summarize(minor)}`)
  return blocking
}

const ROUTES: ReadonlyArray<{ path: string; ready: RegExp | string }> = [
  { path: '/measure', ready: 'لوحة القياس' },
  { path: '/chain', ready: /السند|الطرق/ },
  { path: '/narrators', ready: /الرواة/ },
  { path: '/illal', ready: /العلل/ },
  { path: '/quiz', ready: /اختبار معلوماتك/ },
  { path: '/education', ready: /منهجية علم الحديث/ },
]

test.describe('F16 — A11y (axe-core) sobre las 6 rutas', () => {
  for (const { path, ready } of ROUTES) {
    test(`sin violaciones críticas/serias en ${path}`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByText(ready).first()).toBeVisible()
      const blocking = await audit(page)
      expect(blocking, `violaciones en ${path}:\n${summarize(blocking)}`).toEqual([])
    })
  }

  test('dashboard poblado (gauge + tabla + علل) sin violaciones', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'ذهبي' }).click()
    await page.getByRole('button', { name: 'تحليل' }).click()
    await expect(page.getByRole('meter', { name: 'الدرجة' })).toBeVisible()
    const blocking = await audit(page)
    expect(blocking, `violaciones en dashboard:\n${summarize(blocking)}`).toEqual([])
  })

  test('modal de راوٍ abierto sin violaciones (dialog + focus trap)', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('بحث في الرواة').fill('مالك')
    // Scope to the search listbox — the collections <select> also exposes role=option.
    const listbox = page.getByRole('listbox')
    const options = listbox.getByRole('option')
    await expect(options.first()).toBeVisible()
    await options.first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const blocking = await audit(page)
    expect(blocking, `violaciones con modal abierto:\n${summarize(blocking)}`).toEqual([])
  })
})
