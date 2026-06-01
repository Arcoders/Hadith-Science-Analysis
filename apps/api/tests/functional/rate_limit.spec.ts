import { test } from '@japa/runner'
import { rateLimitConfig } from '#config/ratelimit'
import { seedRbac, seedAnalysisRefs, resetDomain, loginAs, USERS } from './_helpers.js'

/**
 * Rate limiting on the CPU-bound analyze endpoints (plan §6.5 / §10.3). Each
 * identity (authenticated user, else IP) gets a fixed-window budget; exceeding
 * it yields the standard RATE_LIMITED envelope + Retry-After. `.env.test` sets
 * small budgets and `rate_limits` is truncated between tests, so the counters
 * start clean. The loop length is read from the same config the route uses.
 */
const ISNAD = 'حدثنا فلان بن فلان عن فلان عن النبي صلى الله عليه وسلم'

test.group('Rate limiting /analyze', (group) => {
  group.setup(async () => {
    await resetDomain()
    await seedRbac()
  })
  group.each.setup(async () => {
    await resetDomain()
    await seedAnalysisRefs()
  })

  test('allows up to the limit, then 429s with RATE_LIMITED + Retry-After', async ({
    client,
    assert,
  }) => {
    const { limit } = rateLimitConfig.analyze
    for (let i = 0; i < limit; i++) {
      const ok = await client.post('/api/v1/analyze').json({ isnad: ISNAD })
      ok.assertStatus(200)
    }

    const blocked = await client.post('/api/v1/analyze').json({ isnad: ISNAD })
    blocked.assertStatus(429)
    assert.equal(blocked.body().error.code, 'RATE_LIMITED')

    const headers = blocked.headers()
    assert.equal(headers['x-ratelimit-remaining'], '0')
    assert.isAtLeast(Number(headers['retry-after']), 1)
  })

  test('sets X-RateLimit headers on an allowed response', async ({ client, assert }) => {
    const res = await client.post('/api/v1/analyze').json({ isnad: ISNAD })
    res.assertStatus(200)

    const headers = res.headers()
    assert.equal(headers['x-ratelimit-limit'], String(rateLimitConfig.analyze.limit))
    assert.equal(headers['x-ratelimit-remaining'], String(rateLimitConfig.analyze.limit - 1))
  })

  test('throttles per identity — the auth bucket survives an exhausted IP bucket', async ({
    client,
    assert,
  }) => {
    const token = await loginAs(client, USERS.editor)
    const { limit } = rateLimitConfig.analyze

    // Exhaust the anonymous (ip) bucket.
    for (let i = 0; i <= limit; i++) {
      await client.post('/api/v1/analyze').json({ isnad: ISNAD })
    }
    const anon = await client.post('/api/v1/analyze').json({ isnad: ISNAD })
    anon.assertStatus(429)

    // The authenticated identity has its own, untouched budget.
    const authed = await client.post('/api/v1/analyze').json({ isnad: ISNAD }).bearerToken(token)
    authed.assertStatus(200)
    assert.equal(authed.headers()['x-ratelimit-remaining'], String(limit - 1))
  })

  test('/analyze/multi has its own (tighter) budget', async ({ client, assert }) => {
    const { limit } = rateLimitConfig.analyzeMulti
    for (let i = 0; i < limit; i++) {
      const ok = await client.post('/api/v1/analyze/multi').json({ chains: [{ isnad: ISNAD }] })
      ok.assertStatus(200)
    }

    const blocked = await client.post('/api/v1/analyze/multi').json({ chains: [{ isnad: ISNAD }] })
    blocked.assertStatus(429)
    assert.equal(blocked.body().error.code, 'RATE_LIMITED')
  })
})
