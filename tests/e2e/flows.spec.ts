/**
 * F15 — E2E (Playwright): the plan's 5 critical flows.
 *   1. Golden analysis (السلسلة الذهبية) → score + classification.
 *   2. Broken chain → low score + علة قادحة.
 *   3. Multi-طريق comparison (متابعات/شواهد).
 *   4. API fetch (mocked via route) → automatic analysis.
 *   5. Persistence: several analyses + reload → restore from localStorage.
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
    // The ذهبي button fills the السلسلة الذهبية
    await page.getByRole('button', { name: 'ذهبي' }).click()
    await expect(page.getByLabel('نص الإسناد')).toHaveValue(/مالك/)
    await page.getByRole('button', { name: 'تحليل' }).click()

    // Lands on /measure with the gauge populated
    await expect(page).toHaveURL(/\/measure/)
    const meter = page.getByRole('meter', { name: 'الدرجة' })
    await expect(meter).toBeVisible()
    const score = Number(await meter.getAttribute('aria-valuenow'))
    expect(score).toBeGreaterThanOrEqual(70)
    // The analyzed chain is shown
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

    // The العلل tab must show علل (not the clean state)
    await page.getByRole('link', { name: /العلل/ }).click()
    await expect(page.getByText('العلل المرصودة')).toBeVisible()
    await expect(page.getByText('لم تُرصد علل ظاهرة')).toHaveCount(0)
    // Severity summary with قادحة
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
    // bukhari collection + number 1 by default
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

    // The sidebar history has entries
    await expect(page.getByText('السجل الأخير')).toBeVisible()

    // Reload → the store rehydrates from localStorage
    await page.reload()
    // The gauge stays populated (current reconstructed) and the history persists
    const meter = page.getByRole('meter', { name: 'الدرجة' })
    await expect(meter).toBeVisible()
    const score = Number(await meter.getAttribute('aria-valuenow'))
    expect(Number.isNaN(score)).toBe(false)
    // localStorage contains the persisted history
    const raw = await page.evaluate(() => window.localStorage.getItem('sona-analysis'))
    expect(raw).toBeTruthy()
    const parsed = JSON.parse(raw as string) as { state: { history: unknown[] } }
    expect(parsed.state.history.length).toBeGreaterThanOrEqual(3)
  })
})
