import { test } from '@japa/runner'
import NarratorCritique from '#models/narrator_critique'
import {
  seedRbac,
  resetDomain,
  refreshStats,
  loginAs,
  createNarrator,
  createCollection,
  createHadith,
  USERS,
} from './_helpers.js'

/**
 * Dashboard KPIs (plan §4): the materialized views reflect the seeded corpus
 * after a refresh, and the endpoint is gated by `audit.read`.
 */
test.group('Dashboard stats', (group) => {
  group.setup(async () => {
    await resetDomain()
    await seedRbac()
  })
  group.each.setup(() => resetDomain())

  test('reflects the seeded corpus after a refresh', async ({ client, assert }) => {
    const collection = await createCollection('bukhari')
    await createHadith(collection.id, 1, 'إنما الأعمال بالنيات')
    const n1 = await createNarrator({ name: 'مالك بن أنس', layer: 3 })
    await createNarrator({ name: 'نافع', layer: 3 })
    await createNarrator({ name: 'سفيان', layer: 5 })
    await NarratorCritique.create({
      narratorId: n1.id,
      position: 0,
      scholar: 'ابن معين',
      opinion: 'ثقة',
      grade: 0.95,
    })

    await refreshStats()
    const token = await loginAs(client, USERS.editor)
    const res = await client.get('/api/v1/admin/stats').bearerToken(token)
    res.assertStatus(200)

    const body = res.body()
    assert.equal(body.corpus.totalNarrators, 3)
    assert.equal(body.corpus.totalHadiths, 1)
    assert.equal(body.corpus.totalCollections, 1)
    assert.equal(body.corpus.totalCritiques, 1)

    const layer3 = body.byLayer.find((l: { layer: number }) => l.layer === 3)
    const layer5 = body.byLayer.find((l: { layer: number }) => l.layer === 5)
    assert.equal(layer3.narratorCount, 2)
    assert.equal(layer5.narratorCount, 1)

    const bukhari = body.hadithsByCollection.find((h: { key: string }) => h.key === 'bukhari')
    assert.equal(bukhari.count, 1)
  })

  test('viewer cannot read the dashboard stats (403)', async ({ client }) => {
    const token = await loginAs(client, USERS.viewer)
    const res = await client.get('/api/v1/admin/stats').bearerToken(token)
    res.assertStatus(403)
  })
})
