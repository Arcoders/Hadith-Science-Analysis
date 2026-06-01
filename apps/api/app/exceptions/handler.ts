import app from '@adonisjs/core/services/app'
import { HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import type { ErrorCode } from '@sona/contracts'

/**
 * Maps framework exception codes to the API's standard error envelope (plan
 * §6.1) so auth/not-found failures use the same `{ error: { code, message } }`
 * shape as our controllers — one error format across the whole API.
 */
const MAPPED: Record<string, { status: number; code: ErrorCode; message: string }> = {
  E_UNAUTHORIZED_ACCESS: {
    status: 401,
    code: 'UNAUTHENTICATED',
    message: 'Autenticación requerida.',
  },
  E_INVALID_CREDENTIALS: {
    status: 401,
    code: 'UNAUTHENTICATED',
    message: 'Credenciales inválidas.',
  },
  E_ROUTE_NOT_FOUND: { status: 404, code: 'NOT_FOUND', message: 'Recurso no encontrado.' },
}

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    const code = (error as { code?: string })?.code
    const mapped = code ? MAPPED[code] : undefined
    if (mapped) {
      return ctx.response.status(mapped.status).send({
        error: { code: mapped.code, message: mapped.message, requestId: ctx.request.id() },
      })
    }
    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    return super.report(error, ctx)
  }
}
