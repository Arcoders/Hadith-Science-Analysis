import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import { GOLDEN_ISNAD, GOLDEN_MATN } from '@sona/engine'
import { seedRbac, seedAnalysisRefs, resetDomain, loginAs, USERS } from './_helpers.js'

/**
 * Reproducibility contract (plan §6.1): an authenticated analysis is persisted
 * with its engine_version + calibration_profile + dataset_version, and re-running
 * it via /reproduce yields the identical score/classify — against real Postgres.
 */
test.group('Reproducibility contract', (group) => {
  group.setup(async () => {
    await resetDomain()
    await seedRbac()
  })
  group.each.setup(async () => {
    await resetDomain()
    await seedAnalysisRefs()
  })

  test('authenticated /analyze persists the verdict + its trio', async ({ client, assert }) => {
    const token = await loginAs(client, USERS.editor)
    const res = await client
      .post('/api/v1/analyze')
      .json({ isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN })
      .bearerToken(token)
    res.assertStatus(200)
    assert.isNumber(res.body().analysisId)

    const show = await client.get(`/api/v1/analyses/${res.body().analysisId}`).bearerToken(token)
    show.assertStatus(200)
    assert.equal(show.body().engineVersion, '1.0.0')
    assert.equal(show.body().datasetVersion.versionLabel, 'v1.0')
    assert.equal(show.body().calibrationProfile.name, 'default')
    assert.equal(show.body().score, res.body().score)
  })

  test('/reproduce re-derives the identical verdict', async ({ client, assert }) => {
    const token = await loginAs(client, USERS.editor)
    const analysis = await client
      .post('/api/v1/analyze')
      .json({ isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN })
      .bearerToken(token)
    const id = analysis.body().analysisId

    const repro = await client.post(`/api/v1/analyses/${id}/reproduce`).bearerToken(token)
    repro.assertStatus(200)
    assert.isTrue(repro.body().matches)
    assert.equal(repro.body().reproduced.score, analysis.body().score)
    assert.equal(repro.body().reproduced.classify, analysis.body().classify)
  })

  test('anonymous /analyze is not persisted', async ({ client, assert }) => {
    const res = await client
      .post('/api/v1/analyze')
      .json({ isnad: GOLDEN_ISNAD, matn: GOLDEN_MATN })
    res.assertStatus(200)
    assert.isUndefined(res.body().analysisId)

    const count = await db.from('analyses').count('* as total').first()
    assert.equal(Number(count?.total ?? -1), 0)
  })

  test('GET /datasets/current returns the seeded version', async ({ client, assert }) => {
    const res = await client.get('/api/v1/datasets/current')
    res.assertStatus(200)
    assert.equal(res.body().versionLabel, 'v1.0')
  })

  test('analyses + reproduce require authentication', async ({ client }) => {
    const show = await client.get('/api/v1/analyses/1')
    show.assertStatus(401)
    const repro = await client.post('/api/v1/analyses/1/reproduce')
    repro.assertStatus(401)
  })
})
