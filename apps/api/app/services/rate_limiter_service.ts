import db from '@adonisjs/lucid/services/db'

export interface RateLimitResult {
  allowed: boolean
  limit: number
  remaining: number
  /** Seconds until the current window resets (for the `Retry-After` header). */
  retryAfterSeconds: number
}

/**
 * Postgres-backed fixed-window rate limiter (plan §6.5 / §10.3). A single atomic
 * upsert per hit increments the counter for the key's current window, resetting
 * it in-place once the window elapses — so there's exactly one row per identity
 * and no background cleanup. Backed by the shared DB (no Redis yet); the call
 * sites depend only on `hit()`, so the store can be swapped later.
 */
class RateLimiterService {
  async hit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now()
    const { rows } = await db.rawQuery(
      `INSERT INTO rate_limits (key, count, window_start_ms, updated_at)
       VALUES (?, 1, ?, now())
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN rate_limits.window_start_ms + ? <= ?
                      THEN 1 ELSE rate_limits.count + 1 END,
         window_start_ms = CASE WHEN rate_limits.window_start_ms + ? <= ?
                      THEN ? ELSE rate_limits.window_start_ms END,
         updated_at = now()
       RETURNING count, window_start_ms`,
      [key, now, windowMs, now, windowMs, now, now]
    )

    const count = Number(rows[0].count)
    const windowStart = Number(rows[0].window_start_ms)
    const resetAt = windowStart + windowMs
    return {
      allowed: count <= limit,
      limit,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    }
  }
}

export default new RateLimiterService()
