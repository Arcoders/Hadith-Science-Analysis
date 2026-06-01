import { test } from '@japa/runner'
import { seedRbac, seedAnalysisRefs, resetDomain, loginAs, USERS } from './_helpers.js'

/**
 * Multi-chain corroboration (plan §6.1): متابعات/شواهد across several طرق. Two
 * independent chains carrying the same متن must be recognised as a متابعة that
 * counts, and an authenticated analysis is persisted + reproducible.
 */
const MATN = 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى'
const TWO_CHAINS = {
  chains: [
    { isnad: 'حدثنا عبد الله بن يوسف حدثنا مالك عن نافع عن ابن عمر', matn: MATN },
    { isnad: 'حدثنا محمد بن المثنى حدثنا يحيى عن شعبة عن قتادة', matn: MATN },
  ],
}

test.group('Multi-chain analysis', (group) => {
  group.setup(async () => {
    await resetDomain()
    await seedRbac()
  })
  group.each.setup(async () => {
    await resetDomain()
    await seedAnalysisRefs()
  })

  test('independent طرق with identical متن are detected as متابعة', async ({ client, assert }) => {
    const res = await client.post('/api/v1/analyze/multi').json({
      chains: [
        { isnad: 'حدثنا عبد الله بن يوسف حدثنا مالك عن نافع عن ابن عمر', matn: MATN },
        { isnad: 'حدثنا محمد بن المثنى حدثنا يحيى عن شعبة عن قتادة', matn: MATN },
      ],
    })
    res.assertStatus(200)

    const body = res.body()
    assert.lengthOf(body.chains, 2)
    assert.isAtLeast(body.primaryIndex, 0)
    assert.lengthOf(body.corroborators, 1)

    const corr = body.corroborators[0]
    assert.equal(corr.kind, 'متابعة')
    assert.isTrue(corr.counts)
    assert.isAtLeast(corr.matnJaccard, 0.7)
    assert.isAbove(corr.independence, 0)
  })

  test('rejects an empty chains array (422)', async ({ client }) => {
    const res = await client.post('/api/v1/analyze/multi').json({ chains: [] })
    res.assertStatus(422)
  })

  test('rejects a chain with an empty isnad (422)', async ({ client }) => {
    const res = await client.post('/api/v1/analyze/multi').json({ chains: [{ isnad: '' }] })
    res.assertStatus(422)
  })

  test('authenticated /analyze/multi persists + reproduces', async ({ client, assert }) => {
    const token = await loginAs(client, USERS.editor)
    const res = await client.post('/api/v1/analyze/multi').json(TWO_CHAINS).bearerToken(token)
    res.assertStatus(200)
    assert.isNumber(res.body().multiChainId)

    const show = await client
      .get(`/api/v1/multichain/${res.body().multiChainId}`)
      .bearerToken(token)
    show.assertStatus(200)
    assert.equal(show.body().engineVersion, '1.0.0')
    assert.equal(show.body().datasetVersion.versionLabel, 'v1.0')
    assert.equal(show.body().chainCount, 2)
    assert.lengthOf(show.body().corroborationLinks, 1)
    assert.equal(show.body().corroborationLinks[0].kind, 'متابعة')

    const repro = await client
      .post(`/api/v1/multichain/${res.body().multiChainId}/reproduce`)
      .bearerToken(token)
    repro.assertStatus(200)
    assert.isTrue(repro.body().matches)
    assert.equal(repro.body().reproduced.finalGrade, show.body().finalGrade)
  })

  test('anonymous /analyze/multi is not persisted', async ({ client, assert }) => {
    const res = await client.post('/api/v1/analyze/multi').json(TWO_CHAINS)
    res.assertStatus(200)
    assert.isUndefined(res.body().multiChainId)
  })
})
