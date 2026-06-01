import env from '#start/env'

/**
 * Rate-limit budgets for the CPU-bound analyze endpoints (plan §6.5 / §10.3).
 * A pathological or abusive caller must not be able to saturate a worker, so
 * `/analyze` (and the heavier `/analyze/multi`) are throttled per identity
 * (authenticated user, else IP). Defaults are generous for a single-user web
 * session; `.env.test` tightens them so the 429 path is cheap to assert.
 *
 * Backed by Postgres today (one shared store, no extra infra); swappable for a
 * Redis store when Redis lands, without touching call sites.
 */
const windowMs = env.get('RATE_LIMIT_WINDOW_MS', 60_000)

export const rateLimitConfig = {
  analyze: {
    key: 'analyze',
    limit: env.get('ANALYZE_RATE_LIMIT', 30),
    windowMs,
  },
  analyzeMulti: {
    key: 'analyze-multi',
    limit: env.get('ANALYZE_MULTI_RATE_LIMIT', 10),
    windowMs,
  },
} as const
