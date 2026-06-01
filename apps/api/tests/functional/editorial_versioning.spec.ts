import { test } from '@japa/runner'
import { GOLDEN_ISNAD, GOLDEN_MATN } from '@sona/engine'
import {
  seedRbac,
  seedAnalysisRefs,
  resetDomain,
  loginAs,
  createNarrator,
  USERS,
} from './_helpers.js'

/**
 * Editorial corpus versioning (plan §6.1 / DoD Fase 2): an approved/audited
 * corpus mutation inserts a new dataset_versions row, so fresh analyses pin the
 * updated corpus while older analyses keep their original version — and the
 * cached engine is invalidated so the next analysis reflects the change.
 */
const ISNAD_WITH = (name: string) => `حدثنا ${name} عن نافع عن ابن عمر`

/** gradeText of the matched (known) narrator whose name contains `part`, in the result. */
function matchedGrade(
  body: { links: { student: any; teacher: any }[] },
  part: string
): string | null {
  for (const link of body.links) {
    for (const n of [link.student, link.teacher]) {
      if (n && typeof n.name === 'string' && n.name.includes(part) && !n.__unknown) {
        return n.gradeText as string
      }
    }
  }
  return null
}

test.group('Editorial corpus versioning', (group) => {
  group.setup(async () => {
    await resetDomain()
    await seedRbac()
  })
  group.each.setup(async () => {
    await resetDomain()
    await seedAnalysisRefs() // clean v1.0 baseline
  })

  test('an audited edit bumps the dataset version that new analyses pin', async ({
    client,
    assert,
  }) => {
    const token = await loginAs(client, USERS.editor)
    const narrator = await createNarrator()

    // analysis BEFORE the edit pins v1.0
    const before = await client
      .post('/api/v1/analyze')
      .json({ isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN })
      .bearerToken(token)
    const beforeId = before.body().analysisId

    // an audited edit advances the corpus version
    const patch = await client
      .patch(`/api/v1/narrators/${narrator.id}`)
      .json({ gradeValue: 0.4, reason: 'recalibración' })
      .bearerToken(token)
    patch.assertStatus(200)

    const current = await client.get('/api/v1/datasets/current')
    assert.equal(current.body().versionLabel, 'v1.1')

    // a NEW analysis pins v1.1; the earlier one is unchanged at v1.0
    const after = await client
      .post('/api/v1/analyze')
      .json({ isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN })
      .bearerToken(token)
    const afterShow = await client
      .get(`/api/v1/analyses/${after.body().analysisId}`)
      .bearerToken(token)
    assert.equal(afterShow.body().datasetVersion.versionLabel, 'v1.1')

    const beforeShow = await client.get(`/api/v1/analyses/${beforeId}`).bearerToken(token)
    assert.equal(beforeShow.body().datasetVersion.versionLabel, 'v1.0')
  })

  test('a sub-collection approval also bumps the version', async ({ client, assert }) => {
    const contribToken = await loginAs(client, USERS.contributor)
    const editorToken = await loginAs(client, USERS.editor)
    const narrator = await createNarrator()

    const proposal = await client
      .post(`/api/v1/narrators/${narrator.id}/critiques/proposals`)
      .json({ op: 'add', data: { scholar: 'الذهبي', opinion: 'ثقة' } })
      .bearerToken(contribToken)
    const approved = await client
      .post(`/api/v1/proposals/${proposal.body().id}/approve`)
      .bearerToken(editorToken)
    approved.assertStatus(200)

    const current = await client.get('/api/v1/datasets/current')
    assert.equal(current.body().versionLabel, 'v1.1')
  })

  test('editing a narrator invalidates the engine cache (analysis reflects it)', async ({
    client,
    assert,
  }) => {
    const token = await loginAs(client, USERS.editor)
    const narrator = await createNarrator({
      name: 'محمد بن الاختبار',
      gradeText: 'ثقة',
      gradeValue: 0.9,
    })
    const isnad = ISNAD_WITH('محمد بن الاختبار')

    // Prime: this PATCH's after-commit invalidation forces the next analysis to
    // load the corpus with our narrator, regardless of any earlier cached state.
    await client
      .patch(`/api/v1/narrators/${narrator.id}`)
      .json({ city: 'المدينة', reason: 'prime' })
      .bearerToken(token)
    const before = await client.post('/api/v1/analyze').json({ isnad }).bearerToken(token)
    assert.equal(matchedGrade(before.body(), 'محمد بن الاختبار'), 'ثقة')

    // Edit a field the analysis echoes; the next analysis must reflect it.
    await client
      .patch(`/api/v1/narrators/${narrator.id}`)
      .json({ gradeText: 'ضعيف جداً', reason: 'tahqiq' })
      .bearerToken(token)
    const after = await client.post('/api/v1/analyze').json({ isnad }).bearerToken(token)
    assert.equal(matchedGrade(after.body(), 'محمد بن الاختبار'), 'ضعيف جداً')
  })
})
