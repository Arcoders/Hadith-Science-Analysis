import { z, type ZodError } from 'zod'

/**
 * @sona/contracts — the SINGLE SOURCE OF TRUTH for the API's request/response
 * shapes (ADR-012). The server validates with these Zod schemas, the OpenAPI
 * doc is generated from them (zod 4 native JSON Schema), and the typed client
 * will be generated from the same place. No duplicated validation rules.
 */

/** POST /api/v1/analyze — request body. */
export const analyzeRequestSchema = z.object({
  isnad: z.string().min(1, 'El campo «isnad» es obligatorio.'),
  matn: z.string().optional(),
  profileId: z.string().min(1).optional(),
})
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>

/** POST /api/v1/auth/login — request body. */
export const loginRequestSchema = z.object({
  email: z.email('Email inválido.'),
  password: z.string().min(1, 'La contraseña es obligatoria.'),
})
export type LoginRequest = z.infer<typeof loginRequestSchema>

/** GET /api/v1/narrators — query params. */
export const narratorsQuerySchema = z.object({
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})
export type NarratorsQuery = z.infer<typeof narratorsQuerySchema>

/**
 * Editable narrator fields — the academic/biographical scalars (plan §3.1).
 * Shared by the direct edit (PATCH) and the editorial proposal payload, so both
 * paths validate identical rules. `.strict()`: unknown fields are rejected.
 * Cross-field invariants (e.g. death ≥ birth) are enforced on the merged entity
 * in the domain layer, not here.
 */
const narratorEditFields = {
  gradeText: z.string().min(1).optional(),
  gradeValue: z.number().min(0).max(1).optional(),
  birth: z.number().int().nullable().optional(),
  death: z.number().int().nullable().optional(),
  city: z.string().min(1).nullable().optional(),
  narratorType: z.string().min(1).nullable().optional(),
  mudallis: z.boolean().optional(),
  tadlisLevel: z.number().int().min(0).optional(),
  ikhtilat: z.number().int().nullable().optional(),
}

export const narratorEditFieldsSchema = z.object(narratorEditFields).strict()
export type NarratorEditFields = z.infer<typeof narratorEditFieldsSchema>

/** PATCH /api/v1/narrators/:id — direct edit; `reason` is recorded in the audit log. */
export const narratorUpdateSchema = z
  .object({ ...narratorEditFields, reason: z.string().min(1).max(500).optional() })
  .strict()
export type NarratorUpdate = z.infer<typeof narratorUpdateSchema>

/**
 * POST /api/v1/narrators/:id/proposals — propose an edit for review (editorial
 * workflow, plan §3.6). The payload carries the same editable fields; `reason`
 * is the author's justification.
 */
export const proposalCreateSchema = z
  .object({ payload: narratorEditFieldsSchema, reason: z.string().min(1).max(500).optional() })
  .strict()
export type ProposalCreate = z.infer<typeof proposalCreateSchema>

/** POST /api/v1/relations/:id/resolve — confirm (accept) or reject a fuzzy suggestion (§3.7). */
export const relationResolveSchema = z
  .object({ accept: z.boolean(), note: z.string().min(1).max(500).optional() })
  .strict()
export type RelationResolve = z.infer<typeof relationResolveSchema>

/** POST /api/v1/proposals/:id/{approve,reject} — reviewer's optional note. */
export const proposalReviewSchema = z
  .object({ note: z.string().min(1).max(500).optional() })
  .strict()
export type ProposalReview = z.infer<typeof proposalReviewSchema>

/**
 * GET /api/v1/narrators/:id/graph — شيخ/تلميذ graph traversal (plan §3.2).
 * `depth` bounds the recursive walk; `direction` chooses ascending (teachers),
 * descending (students) or both.
 */
export const narratorGraphQuerySchema = z.object({
  depth: z.coerce.number().int().min(1).max(6).optional(),
  direction: z.enum(['teachers', 'students', 'both']).optional(),
})
export type NarratorGraphQuery = z.infer<typeof narratorGraphQuerySchema>

/**
 * GET /api/v1/search/hadiths — Arabic full-text search over matn/isnad (plan
 * §6.3). `q` is normalized with the engine before building the tsquery, so
 * matches are tashkeel/letter-form insensitive.
 */
export const searchHadithsQuerySchema = z.object({
  q: z.string().min(1, 'La búsqueda «q» es obligatoria.'),
  collection: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
})
export type SearchHadithsQuery = z.infer<typeof searchHadithsQuerySchema>

/** Stable error-code enum used across the API. */
export const errorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'UNAUTHENTICATED',
  'NOT_FOUND',
  'FORBIDDEN',
  'CONFLICT',
  'RATE_LIMITED',
  'INTERNAL',
])
export type ErrorCode = z.infer<typeof errorCodeSchema>

/** Standard error envelope returned by every endpoint on failure. */
export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    details: z.array(z.object({ path: z.string(), issue: z.string() })).optional(),
    requestId: z.string().optional(),
  }),
})
export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>

/** Maps a Zod validation error into the standard `details` array. */
export function zodIssuesToDetails(error: ZodError): { path: string; issue: string }[] {
  return error.issues.map((i) => ({ path: i.path.join('.') || '(root)', issue: i.message }))
}

/**
 * Minimal OpenAPI 3.1 document generated from the Zod contracts via zod 4's
 * native `z.toJSONSchema`. Expanded endpoint-by-endpoint as the API grows.
 */
export function buildOpenApiDocument() {
  return {
    openapi: '3.1.0',
    info: { title: 'SONA API', version: '1.0.0', description: 'مختبر تحليل الأسانيد — API' },
    paths: {
      '/api/v1/analyze': {
        post: {
          summary: 'Analiza un isnād + متن y devuelve درجة/رتبة/علل',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: z.toJSONSchema(analyzeRequestSchema) } },
          },
          responses: {
            '200': { description: 'AnalysisResult' },
            '422': {
              description: 'Validation error',
              content: { 'application/json': { schema: z.toJSONSchema(errorEnvelopeSchema) } },
            },
          },
        },
      },
    },
  }
}
