import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import rateLimiter from '#services/rate_limiter_service'

export interface ThrottleOptions {
  /** Bucket name (e.g. 'analyze') — combined with the caller identity into the key. */
  key: string
  limit: number
  windowMs: number
}

/**
 * Per-identity throttle for CPU-bound endpoints (plan §6.5 / §10.3). Identity is
 * the authenticated user when a valid token is present, else the client IP
 * (§6.5: by user/token on authenticated, by IP on public). The optional
 * `auth.check()` is idempotent with the controller's own optional check.
 *
 * On every request it sets `X-RateLimit-Limit`/`-Remaining`; on rejection it
 * returns the standard `RATE_LIMITED` envelope (§6.1) plus `Retry-After`.
 */
export default class ThrottleMiddleware {
  async handle(ctx: HttpContext, next: NextFn, options: ThrottleOptions) {
    const guard = ctx.auth.use('api')
    await guard.check()
    const identity = guard.user ? `user:${guard.user.id}` : `ip:${ctx.request.ip()}`
    const key = `${options.key}:${identity}`

    const result = await rateLimiter.hit(key, options.limit, options.windowMs)
    ctx.response.header('X-RateLimit-Limit', String(result.limit))
    ctx.response.header('X-RateLimit-Remaining', String(result.remaining))

    if (!result.allowed) {
      ctx.response.header('Retry-After', String(result.retryAfterSeconds))
      return ctx.response.status(429).send({
        error: {
          code: 'RATE_LIMITED',
          message: 'Demasiadas peticiones. Inténtalo de nuevo más tarde.',
          requestId: ctx.request.id(),
        },
      })
    }

    return next()
  }
}
