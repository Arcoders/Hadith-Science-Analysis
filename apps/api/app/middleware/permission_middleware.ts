import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

/**
 * RBAC gate (plan §7): requires the authenticated user to hold ALL the given
 * permission slugs (granted through their roles). Must run after `auth`.
 * Returns the standard FORBIDDEN error envelope (§6.1) on denial.
 */
export default class PermissionMiddleware {
  async handle(ctx: HttpContext, next: NextFn, options: { permissions: string[] }) {
    const user = ctx.auth.getUserOrFail()
    const granted = await user.permissionSlugs()
    const missing = options.permissions.filter((p) => !granted.has(p))
    if (missing.length > 0) {
      return ctx.response.status(403).send({
        error: {
          code: 'FORBIDDEN',
          message: 'No tienes permiso para esta acción.',
          details: missing.map((p) => ({ path: p, issue: 'permission required' })),
        },
      })
    }
    return next()
  }
}
