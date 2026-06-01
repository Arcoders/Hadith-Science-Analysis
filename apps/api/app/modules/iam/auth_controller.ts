import type { HttpContext } from '@adonisjs/core/http'
import { loginRequestSchema, zodIssuesToDetails } from '@sona/contracts'
import User from '#models/user'

/**
 * Authentication endpoints (plan §7). Issues opaque DB access tokens; the API is
 * stateless (no server session). Validation uses the shared Zod contract (§1.3).
 */
export default class AuthController {
  /** POST /api/v1/auth/login → { token, user }. */
  async login({ request, response }: HttpContext) {
    const parsed = loginRequestSchema.safeParse(request.body())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos de acceso inválidos.',
          details: zodIssuesToDetails(parsed.error),
        },
      })
    }

    const { email, password } = parsed.data
    const user = await User.verifyCredentials(email, password)
    const token = await User.accessTokens.create(user, ['*'], { name: 'api-login' })

    return response.ok({
      token: token.value!.release(),
      type: 'bearer',
      expiresAt: token.expiresAt,
      user: { id: user.id, email: user.email, fullName: user.fullName },
    })
  }

  /** GET /api/v1/auth/me → identity + roles + permissions (requires auth). */
  async me({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    await user.load('roles')
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roles: user.roles.map((r) => r.slug),
      permissions: [...(await user.permissionSlugs())].sort(),
    }
  }

  /** POST /api/v1/auth/logout → revokes the current token (requires auth). */
  async logout({ auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    await User.accessTokens.delete(user, user.currentAccessToken.identifier)
    return response.ok({ revoked: true })
  }
}
