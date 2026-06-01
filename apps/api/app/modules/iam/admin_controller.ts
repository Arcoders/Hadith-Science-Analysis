import type { HttpContext } from '@adonisjs/core/http'

/**
 * Admin-only probe used to demonstrate the RBAC gate end-to-end (plan §4/§7):
 * the route is guarded by `auth` + `permission:user.manage`, so only admin/owner
 * may reach it. Real admin modules (editorial, users) build on the same gate.
 */
export default class AdminController {
  async ping({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    return { ok: true, scope: 'admin', actor: user.email }
  }
}
