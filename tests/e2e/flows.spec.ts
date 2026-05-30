/**
 * F15 — E2E (Playwright): los 5 flujos críticos del plan.
 *   1. Análisis golden (السلسلة الذهبية) → score + clasificación.
 *   2. Cadena rota → score bajo + علة قادحة.
 *   3. Comparación multi-طريق (متابعات/شواهد).
 *   4. Fetch del API (mockeado vía route) → análisis automático.
 *   5. Persistencia: varios análisis + reload → restore desde localStorage.
 */
import { test, expect, type Page } from '@playwright/test'

async function analyzeManual(page: Page, isnad: string, matn = '') {
  await page.getByLabel('نص الإسناد').fill(isnad)
  if (matn) await page.getByLabel('نص المتن').fill(matn)
  await page.getByRole('button', { name: 'تحليل' }).click()
}

test.describe('Hadith Lab — flujos críticos', () => {
  test('1. análisis golden muestra score y clasificación', async ({ page }) => {
    await page.goto('/')
    // Botón ذهبي rellena la السلسلة الذهبية
    await page.getByRole('button', { name: 'ذهبي' }).click()
    await expect(page.getByLabel('نص الإسناد')).toHaveValue(/مالك/)
    await page.getByRole('button', { name: 'تحليل' }).click()

    // Aterriza en /measure con el gauge poblado
    await expect(page).toHaveURL(/\/measure/)
    const meter = page.getByRole('meter', { name: 'الدرجة' })
    await expect(meter).toBeVisible()
    const score = Number(await meter.getAttribute('aria-valuenow'))
    expect(score).toBeGreaterThanOrEqual(70)
    // La cadena analizada se muestra
    await expect(page.getByText('الحالة المحلَّلة')).toBeVisible()
  })

  test('2. cadena rota produce علة قادحة', async ({ page }) => {
    await page.goto('/')
    // البخاري (ط10, ت256) عن ابن مسعود (ط1, ت32) — لقاء مستحيل
    await analyzeManual(
      page,
      'حدثنا محمد بن إسماعيل البخاري عن عبد الله بن مسعود قال:',
      'متن للاختبار',
    )
    await expect(page).toHaveURL(/\/measure/)

    // Tab العلل debe mostrar علل (no el estado limpio)
    await page.getByRole('link', { name: /العلل/ }).click()
    await expect(page.getByText('العلل المرصودة')).toBeVisible()
    await expect(page.getByText('لم تُرصد علل ظاهرة')).toHaveCount(0)
    // Resumen de severidad con قادحة
    await expect(page.getByText(/قادحة:/)).toBeVisible()
  })

  test('3. comparación de طرق متعددة (متابعات)', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: /السند/ }).click()

    await page.getByLabel('إسناد الطريق 1').fill('حدثنا الحارث الأعور عن علي قال:')
    await page.getByLabel('متن الطريق 1').fill('العلم خزائن ومفاتيحها السؤال')
    await page.getByLabel('إسناد الطريق 2').fill('حدثنا وكيع عن سفيان عن منصور عن مجاهد قال:')
    await page.getByLabel('متن الطريق 2').fill('العلم خزائن ومفاتيحها السؤال')

    await page.getByRole('button', { name: 'حلّل الطرق' }).click()
    await expect(page.getByText('الرتبة الأصلية:')).toBeVisible()
    await expect(page.getByText(/تقوية المتابعات/)).toBeVisible()
  })

  test('4. fetch del API (mock) analiza automáticamente', async ({ page }) => {
    const arab =
      'حَدَّثَنَا الْحُمَيْدِيُّ عَبْدُ اللَّهِ بْنُ الزُّبَيْرِ قَالَ حَدَّثَنَا سُفْيَانُ ' +
      'عَنْ يَحْيَى بْنِ سَعِيدٍ الْأَنْصَارِيِّ عَنْ عَلْقَمَةَ بْنِ وَقَّاصٍ ' +
      'عَنْ عُمَرَ بْنِ الْخَطَّابِ سَمِعْتُ رَسُولَ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ يَقُولُ ' +
      'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ'
    await page.route('**/books/bukhari/1', (route) =>
      route.fulfill({ json: { data: { contents: { number: 1, arab } } } }),
    )

    await page.goto('/')
    // colección bukhari + número 1 por defecto
    await page.getByRole('button', { name: 'تحميل' }).click()

    await expect(page).toHaveURL(/\/measure/)
    await expect(page.getByRole('meter', { name: 'الدرجة' })).toBeVisible()
    await expect(page.getByText('الحالة المحلَّلة')).toBeVisible()
  })

  test('5. persistencia: análisis sobreviven al reload', async ({ page }) => {
    await page.goto('/')
    await analyzeManual(page, 'حدثنا مالك عن نافع عن عبد الله بن عمر قال:', 'متن أول')
    await page.goto('/')
    await analyzeManual(page, 'حدثنا شعبة عن قتادة عن أنس قال:', 'متن ثان')
    await page.goto('/')
    await analyzeManual(page, 'حدثنا سفيان عن الأعمش عن أبي وائل قال:', 'متن ثالث')

    // El historial del sidebar tiene entradas
    await expect(page.getByText('السجل الأخير')).toBeVisible()

    // Reload → el store rehidrata desde localStorage
    await page.reload()
    // El gauge sigue poblado (current reconstruido) y el historial persiste
    const meter = page.getByRole('meter', { name: 'الدرجة' })
    await expect(meter).toBeVisible()
    const score = Number(await meter.getAttribute('aria-valuenow'))
    expect(Number.isNaN(score)).toBe(false)
    // localStorage contiene el historial persistido
    const raw = await page.evaluate(() => window.localStorage.getItem('sona-analysis'))
    expect(raw).toBeTruthy()
    const parsed = JSON.parse(raw as string) as { state: { history: unknown[] } }
    expect(parsed.state.history.length).toBeGreaterThanOrEqual(3)
  })
})
