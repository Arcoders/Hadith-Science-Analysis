/**
 * F16 — Auditoría de accesibilidad (axe-core) sobre las 6 rutas + estados
 * dinámicos (dashboard poblado, modal de راوٍ abierto).
 *
 * Gate del plan: «0 violations críticas». Aquí endurecemos a 0 violations de
 * impacto critical|serious sobre WCAG 2.1 A/AA. Las violaciones moderate/minor
 * se imprimen como aviso pero no rompen el build (decisión documentada en
 * CALIBRATION.md §F16).
 *
 * Nota sobre contraste: los botones `.btn`/`tab activo` usan un
 * `linear-gradient` sin background-color sólido; axe no puede calcular su
 * contraste y los reporta en `incomplete` (no en `violations`). El contraste
 * real se verifica aparte en CALIBRATION.md §F16.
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
    // Scope al listbox de búsqueda — el <select> de colecciones también expone role=option.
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
