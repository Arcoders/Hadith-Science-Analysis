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

/**
 * POST /api/v1/analyze/multi — متابعات/شواهد over several طرق (plan §6.1). Each
 * chain is an isnād (+ optional متن); the engine picks the strongest as primary
 * and weighs the others as corroborators. Bounded to protect the CPU (§10.3).
 */
export const analyzeMultiRequestSchema = z.object({
  chains: z
    .array(
      z.object({
        isnad: z.string().min(1, 'El campo «isnad» es obligatorio.'),
        matn: z.string().optional(),
      }),
    )
    .min(1, 'Se requiere al menos un إسناد.')
    .max(20, 'Máximo 20 طرق por petición.'),
})
export type AnalyzeMultiRequest = z.infer<typeof analyzeMultiRequestSchema>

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
 * DELETE /api/v1/narrators/:id and POST /api/v1/narrators/:id/restore — body.
 * A narrator is never physically removed (plan §2.4): delete sets `deleted_at`,
 * restore clears it. Both are audited; `reason` is the optional justification.
 */
export const narratorDeleteSchema = z
  .object({ reason: z.string().min(1).max(500).optional() })
  .strict()
export type NarratorDelete = z.infer<typeof narratorDeleteSchema>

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

/* ──────────────────────────────────────────────────────────────────────────
 * Narrator sub-entity editorial operations (plan §3.1/§3.6)
 *
 * Critiques (جرح وتعديل), sources (academic provenance) and شيخ/تلميذ relations
 * are edited through the SAME proposal→review→approve workflow as scalar fields,
 * but as add/update/remove operations on a sub-collection. A proposal carries an
 * `op` discriminator; `add`/`update` carry `data`, `update`/`remove` a `targetId`
 * (the sub-row id). The reviewer approves with the generic /proposals endpoints.
 * ────────────────────────────────────────────────────────────────────────── */

export const subEntityKindSchema = z.enum(['critique', 'source', 'relation'])
export type SubEntityKind = z.infer<typeof subEntityKindSchema>

/** Classical works cited as a narrator's provenance (matches the DB enum, §2.1). */
export const narratorSourceWorks = [
  'taqrib',
  'kashif',
  'tahdhib',
  'jarh',
  'mizan',
  'siyar',
  'lisan',
  'other',
] as const

/** جرح وتعديل — a scholar's verdict. `scholar` is the key field for an `add`. */
export const critiqueDataSchema = z
  .object({
    scholar: z.string().min(1),
    opinion: z.string().min(1).optional(),
    grade: z.number().min(0).max(1).nullable().optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()

/** Academic provenance — `work` (classical source) is required for an `add`. */
export const sourceDataSchema = z
  .object({
    work: z.enum(narratorSourceWorks),
    volume: z.number().int().nullable().optional(),
    page: z.number().int().nullable().optional(),
    entry: z.number().int().nullable().optional(),
    note: z.string().min(1).nullable().optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()

/**
 * A شيخ/تلميذ edge added/edited by hand. `relatedNarratorId` (optional) is the
 * editor pre-resolving the edge to a real narrator; left out, the edge stays
 * `unresolved` for the resolution queue (§3.7). The `*_norm` is derived server-side.
 */
export const relationDataSchema = z
  .object({
    direction: z.enum(['teacher', 'student']),
    relatedName: z.string().min(1),
    relatedNarratorId: z.number().int().positive().nullable().optional(),
  })
  .strict()

const reasonField = z.string().min(1).max(500).optional()

/**
 * Builds the add/update/remove discriminated union for a sub-collection: `add`
 * needs the full `data`, `update` a `targetId` + partial `data`, `remove` only a
 * `targetId`. `.strict()` rejects unknown keys; target ownership (the row belongs
 * to the parent narrator) is enforced in the domain layer at propose + approve.
 */
function subEntityProposal<S extends z.ZodObject>(dataSchema: S) {
  return z.discriminatedUnion('op', [
    z.object({ op: z.literal('add'), data: dataSchema, reason: reasonField }).strict(),
    z
      .object({
        op: z.literal('update'),
        targetId: z.number().int().positive(),
        data: dataSchema.partial(),
        reason: reasonField,
      })
      .strict(),
    z
      .object({
        op: z.literal('remove'),
        targetId: z.number().int().positive(),
        reason: reasonField,
      })
      .strict(),
  ])
}

export const critiqueProposalSchema = subEntityProposal(critiqueDataSchema)
export const sourceProposalSchema = subEntityProposal(sourceDataSchema)
export const relationProposalSchema = subEntityProposal(relationDataSchema)
export type CritiqueProposal = z.infer<typeof critiqueProposalSchema>
export type SourceProposal = z.infer<typeof sourceProposalSchema>
export type RelationProposal = z.infer<typeof relationProposalSchema>

/** The proposal schema for a given sub-collection kind. */
export const subEntityProposalSchemas = {
  critique: critiqueProposalSchema,
  source: sourceProposalSchema,
  relation: relationProposalSchema,
} as const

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
