import { test } from '@japa/runner'

/**
 * Multi-chain corroboration (plan §6.1): متابعات/شواهد across several طرق. Two
 * independent chains carrying the same متن must be recognised as a متابعة that
 * counts. Stateless endpoint — no DB fixtures required.
 */
const MATN = 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى'

test.group('Multi-chain analysis', () => {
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
})
