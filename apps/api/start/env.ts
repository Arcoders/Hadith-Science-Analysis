/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.string(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']),

  /*
  |----------------------------------------------------------
  | Variables for configuring database connection
  |----------------------------------------------------------
  */
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Rate limiting for the CPU-bound analyze endpoints (§6.5/§10.3).
  | Optional — sensible defaults live in config/ratelimit.ts; tests
  | tighten them via .env.test for fast, deterministic 429 assertions.
  |----------------------------------------------------------
  */
  ANALYZE_RATE_LIMIT: Env.schema.number.optional(),
  ANALYZE_MULTI_RATE_LIMIT: Env.schema.number.optional(),
  RATE_LIMIT_WINDOW_MS: Env.schema.number.optional(),
})
