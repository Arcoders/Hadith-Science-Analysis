import type { HttpContext } from '@adonisjs/core/http'
import { searchHadithsQuerySchema, zodIssuesToDetails } from '@sona/contracts'
import db from '@adonisjs/lucid/services/db'
import { normText } from '@sona/engine'

const TSQUERY = "websearch_to_tsquery('arabic_sona', ?)"

/**
 * Arabic full-text search (plan §6.3). The query `q` is normalized with the same
 * engine normalizer as the indexed text (ADR-013), then matched against the
 * generated `search_vector` and ranked by ts_rank — so results are
 * tashkeel/letter-form insensitive.
 */
export default class SearchController {
  async hadiths({ request, response }: HttpContext) {
    const parsed = searchHadithsQuerySchema.safeParse(request.qs())
    if (!parsed.success) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Parámetros de búsqueda inválidos.',
          details: zodIssuesToDetails(parsed.error),
          requestId: request.id(),
        },
      })
    }

    const { q, collection, page = 1, limit = 20 } = parsed.data
    const qNorm = normText(q)
    if (!qNorm) {
      return response.status(422).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'La búsqueda no contiene términos válidos.',
          requestId: request.id(),
        },
      })
    }

    const applyFilters = (qb: ReturnType<typeof db.from>) => {
      qb.whereRaw(`h.search_vector @@ ${TSQUERY}`, [qNorm])
      if (collection) qb.where('c.slug', collection)
    }

    const countRow = await db
      .from('hadiths as h')
      .join('collections as c', 'c.id', 'h.collection_id')
      .where(applyFilters)
      .count('* as total')
      .first()
    const total = Number(countRow?.total ?? 0)

    const rows = await db
      .from('hadiths as h')
      .join('collections as c', 'c.id', 'h.collection_id')
      .select(
        'h.number_in_collection as number',
        'c.slug as collection',
        'c.name_ar as source',
        'h.matn_text as matn',
        'h.grade_label as grade'
      )
      .select(db.raw(`ts_rank(h.search_vector, ${TSQUERY}) as rank`, [qNorm]))
      .where(applyFilters)
      .orderBy('rank', 'desc')
      .orderBy('h.number_in_collection', 'asc')
      .offset((page - 1) * limit)
      .limit(limit)

    return response.ok({
      meta: { total, page, perPage: limit, lastPage: Math.max(1, Math.ceil(total / limit)) },
      data: rows.map((r) => ({
        id: `${r.collection}-${r.number}`,
        collection: r.collection,
        number: r.number,
        source: r.source,
        grade: r.grade,
        matn: r.matn,
        rank: Number(r.rank),
      })),
    })
  }
}
