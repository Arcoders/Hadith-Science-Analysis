import type { HttpContext } from '@adonisjs/core/http'
import {
  narratorsQuerySchema,
  narratorUpdateSchema,
  narratorDeleteSchema,
  narratorGraphQuerySchema,
  zodIssuesToDetails,
} from '@sona/contracts'
import db from '@adonisjs/lucid/services/db'
import Narrator from '#models/narrator'
import NarratorCritique from '#models/narrator_critique'
import NarratorSourceModel from '#models/narrator_source'
import NarratorRelation from '#models/narrator_relation'
import { applyNarratorEdit, validateMergedNarrator } from '#modules/narrators/narrator_editor'
import { softDeleteNarrator, restoreNarrator } from '#modules/narrators/narrator_lifecycle'
import { normName } from '@sona/engine'

/**
 * Read endpoints for the narrator corpus.
 *   GET /api/v1/narrators?q=&page=&limit=  — paginated search (normalized name)
 *   GET /api/v1/narrators/:id
 *
 * Query params are validated against the `@sona/contracts` Zod schema.
 */
export default class NarratorsController {
  async index({ request, response }: HttpContext) {
    const parsed = narratorsQuerySchema.safeParse(request.qs())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Parámetros de consulta inválidos.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const { q, page = 1, limit = 20 } = parsed.data
    const query = Narrator.query().whereNull('deletedAt') // hide trashed rawis (§2.4)
    const qNorm = q?.trim() ? normName(q) : ''

    if (qNorm) {
      // OCR-tolerant fuzzy search (plan §2.5b): substring OR trigram similarity
      // (idx_narrators_name_trgm), ranked by closeness. `name_norm` is normalized
      // by the same engine normalizer as the query (ADR-013).
      query
        .where((b) => {
          b.whereILike('name_norm', `%${qNorm}%`).orWhereRaw('similarity(name_norm, ?) > 0.25', [
            qNorm,
          ])
        })
        .orderByRaw('similarity(name_norm, ?) DESC', [qNorm])
        .orderBy('layer', 'asc')
    } else {
      query.orderBy('layer').orderBy('name')
    }

    return response.ok(await query.paginate(page, limit))
  }

  async show({ params, response }: HttpContext) {
    const narrator = await Narrator.query().where('id', params.id).whereNull('deletedAt').first()
    if (!narrator) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Narrator not found.' },
      })
    }
    return response.ok(narrator)
  }

  /** GET /api/v1/narrators/:id/critiques — جرح وتعديل (normalized table, §3). */
  async critiques({ params, response }: HttpContext) {
    const rows = await NarratorCritique.query()
      .where('narratorId', params.id)
      .orderBy('position', 'asc')
    return response.ok(rows)
  }

  /** GET /api/v1/narrators/:id/sources — academic provenance (normalized table, §3.4). */
  async sources({ params, response }: HttpContext) {
    const rows = await NarratorSourceModel.query()
      .where('narratorId', params.id)
      .orderBy('position', 'asc')
    return response.ok(rows)
  }

  /**
   * GET /api/v1/narrators/:id/relations?direction=teacher|student — the شيخ/تلميذ
   * graph edges with their resolution (plan §3.3). Resolved edges preload the
   * related narrator's id/name/layer.
   */
  async relations({ params, request, response }: HttpContext) {
    const direction = request.qs().direction
    const query = NarratorRelation.query()
      .where('narratorId', params.id)
      .preload('relatedNarrator', (b) => b.select('id', 'name', 'layer'))
      .orderBy('direction', 'asc')
      .orderBy('id', 'asc')
    if (direction === 'teacher' || direction === 'student') {
      query.where('direction', direction)
    }
    return response.ok(await query)
  }

  /**
   * GET /api/v1/narrators/:id/graph?depth=N&direction=teachers|students|both —
   * recursive شيخ/تلميذ traversal over resolved relations (plan §2.5c / §3.2),
   * with depth bound and cycle protection. Returns {nodes, edges} ready for the
   * front-end visualizations (Timeline/GeoRoute/Radar).
   */
  async graph({ params, request, response }: HttpContext) {
    const parsed = narratorGraphQuerySchema.safeParse(request.qs())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Parámetros del grafo inválidos.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const root = await Narrator.query().where('id', params.id).whereNull('deletedAt').first()
    if (!root) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Narrator not found.', requestId: request.id() },
      })
    }

    const { depth = 2, direction = 'both' } = parsed.data
    const dirs =
      direction === 'both'
        ? ['teacher', 'student']
        : [direction === 'teachers' ? 'teacher' : 'student']

    const nodeIds = new Set<number>([root.id])
    const edges: { source: number; target: number; direction: string; depth: number }[] = []

    for (const dir of dirs) {
      const result = await db.rawQuery(
        `WITH RECURSIVE chain AS (
           SELECT narrator_id AS source, related_narrator_id AS target, 1 AS depth,
                  ARRAY[narrator_id, related_narrator_id] AS path
             FROM narrator_relations
            WHERE narrator_id = ? AND direction = ? AND related_narrator_id IS NOT NULL
           UNION ALL
           SELECT r.narrator_id, r.related_narrator_id, c.depth + 1, c.path || r.related_narrator_id
             FROM narrator_relations r
             JOIN chain c ON r.narrator_id = c.target
            WHERE r.direction = ? AND r.related_narrator_id IS NOT NULL
              AND c.depth < ? AND NOT r.related_narrator_id = ANY(c.path)
         )
         SELECT source, target, min(depth) AS depth FROM chain GROUP BY source, target`,
        [root.id, dir, dir, depth]
      )
      for (const row of result.rows) {
        const source = Number(row.source)
        const target = Number(row.target)
        nodeIds.add(source)
        nodeIds.add(target)
        edges.push({ source, target, direction: dir, depth: Number(row.depth) })
      }
    }

    const nodes = await Narrator.query()
      .whereIn('id', [...nodeIds])
      .select('id', 'name', 'layer')

    return response.ok({
      root: { id: root.id, name: root.name, layer: root.layer },
      depth,
      direction,
      nodes: nodes.map((n) => ({ id: n.id, name: n.name, layer: n.layer })),
      edges,
    })
  }

  /**
   * PATCH /api/v1/narrators/:id — audited editorial edit of a narrator's
   * academic/biographical scalars. Gated by `narrator.update` (route). The save,
   * the entity_version snapshot and the audit_log are written in ONE transaction
   * (plan §2.4 / §3.6, ADR-014). Zod validates the shape; the domain invariant
   * (death ≥ birth) is checked on the merged entity.
   */
  async update({ params, request, response, auth }: HttpContext) {
    const parsed = narratorUpdateSchema.safeParse(request.body())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos de edición inválidos.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const narrator = await Narrator.find(params.id)
    if (!narrator) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Narrator not found.', requestId: request.id() },
      })
    }

    const { reason, ...fields } = parsed.data
    if (Object.keys(fields).length === 0) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'No hay campos para actualizar.',
          requestId: request.id(),
        },
      })
    }

    // Domain invariant (plan §3.1), checked on the merged entity before applying.
    const invalid = validateMergedNarrator(narrator, fields)
    if (invalid) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'La fecha de fallecimiento no puede ser anterior al nacimiento.',
          details: [invalid],
          requestId: request.id(),
        },
      })
    }

    await db.transaction((trx) =>
      applyNarratorEdit(
        narrator,
        fields,
        {
          actorId: auth.getUserOrFail().id,
          reason,
          ip: request.ip(),
          userAgent: request.header('user-agent') ?? null,
        },
        trx
      )
    )

    return response.ok(narrator.serialize())
  }

  /**
   * DELETE /api/v1/narrators/:id — soft delete (plan §2.4: never a physical
   * DELETE). Gated by `narrator.delete`. Sets `deleted_at`, writes the audit +
   * entity_version, and bumps the corpus version (so the engine cache drops it
   * and fresh analyses no longer see this rawi) — all in one transaction.
   */
  async destroy({ params, request, response, auth }: HttpContext) {
    const parsed = narratorDeleteSchema.safeParse(request.body())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos inválidos.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const narrator = await Narrator.query().where('id', params.id).whereNull('deletedAt').first()
    if (!narrator) {
      return response.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Narrator not found.', requestId: request.id() },
      })
    }

    await db.transaction((trx) =>
      softDeleteNarrator(
        narrator,
        {
          actorId: auth.getUserOrFail().id,
          reason: parsed.data.reason ?? null,
          ip: request.ip(),
          userAgent: request.header('user-agent') ?? null,
        },
        trx
      )
    )

    return response.ok({ id: narrator.id, deletedAt: narrator.deletedAt })
  }

  /**
   * POST /api/v1/narrators/:id/restore — undo a soft delete (plan §2.4). Gated by
   * `narrator.delete`. Only a trashed narrator can be restored (else 404). Clears
   * `deleted_at`, audits, and bumps the corpus version (re-adds it to the engine).
   */
  async restore({ params, request, response, auth }: HttpContext) {
    const parsed = narratorDeleteSchema.safeParse(request.body())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos inválidos.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const narrator = await Narrator.query().where('id', params.id).whereNotNull('deletedAt').first()
    if (!narrator) {
      return response.status(404).send({
        error: {
          code: 'NOT_FOUND',
          message: 'Narrator not found or not deleted.',
          requestId: request.id(),
        },
      })
    }

    await db.transaction((trx) =>
      restoreNarrator(
        narrator,
        {
          actorId: auth.getUserOrFail().id,
          reason: parsed.data.reason ?? null,
          ip: request.ip(),
          userAgent: request.header('user-agent') ?? null,
        },
        trx
      )
    )

    return response.ok(narrator.serialize())
  }
}
