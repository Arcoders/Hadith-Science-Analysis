import { test } from '@japa/runner'
import { normName } from '@sona/engine'
import NarratorRelation from '#models/narrator_relation'
import { resetDomain, createNarrator, createCollection, createHadith } from './_helpers.js'

/**
 * Functional coverage of the Arabic FTS (plan §6.3) and the recursive شيخ/تلميذ
 * graph traversal (plan §2.5c/§3.2) against a real Postgres — the generated
 * tsvector + the recursive CTE are Postgres-specific (ADR-009).
 */
test.group('Arabic FTS', (group) => {
  group.each.setup(() => resetDomain())

  test('matches regardless of hamza/tashkeel form', async ({ client, assert }) => {
    const collection = await createCollection('bukhari')
    await createHadith(collection.id, 1, 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى')

    // query carries the hamza form الأعمال; the index stored the plain-alef norm
    const res = await client.get('/api/v1/search/hadiths').qs({ q: 'الأعمال' })
    res.assertStatus(200)
    assert.isAtLeast(res.body().meta.total, 1)
    assert.equal(res.body().data[0].id, 'bukhari-1')
  })

  test('returns empty for an absent term', async ({ client, assert }) => {
    const collection = await createCollection('bukhari')
    await createHadith(collection.id, 1, 'إنما الأعمال بالنيات')

    const res = await client.get('/api/v1/search/hadiths').qs({ q: 'الصلاة' })
    res.assertStatus(200)
    assert.equal(res.body().meta.total, 0)
    assert.lengthOf(res.body().data, 0)
  })
})

test.group('Narrator شيخ/تلميذ graph', (group) => {
  group.each.setup(() => resetDomain())

  test('traverses resolved teacher relations to depth 2', async ({ client, assert }) => {
    const student = await createNarrator({ name: 'عبد الله بن عمر' })
    const teacher = await createNarrator({ name: 'نافع مولى ابن عمر' })
    const grandTeacher = await createNarrator({ name: 'مالك بن أنس' })

    const edge = (fromId: number, related: { id: number; name: string }) =>
      NarratorRelation.create({
        narratorId: fromId,
        direction: 'teacher',
        relatedName: related.name,
        relatedNameNorm: normName(related.name),
        relatedNarratorId: related.id,
        confidence: 1,
        resolutionStatus: 'resolved',
        resolutionMethod: 'manual',
      })
    await edge(student.id, teacher)
    await edge(teacher.id, grandTeacher)

    const res = await client
      .get(`/api/v1/narrators/${student.id}/graph`)
      .qs({ direction: 'teachers', depth: 2 })
    res.assertStatus(200)

    const body = res.body()
    const nodeIds = body.nodes.map((n: { id: number }) => n.id)
    assert.includeMembers(nodeIds, [student.id, teacher.id, grandTeacher.id])

    const hasEdge = (s: number, t: number) =>
      body.edges.some((e: { source: number; target: number }) => e.source === s && e.target === t)
    assert.isTrue(hasEdge(student.id, teacher.id), 'student → teacher (depth 1)')
    assert.isTrue(hasEdge(teacher.id, grandTeacher.id), 'teacher → grandTeacher (depth 2)')
  })

  test('depth 1 stops before the grand-teacher', async ({ client, assert }) => {
    const student = await createNarrator({ name: 'عبد الله بن عمر' })
    const teacher = await createNarrator({ name: 'نافع مولى ابن عمر' })
    const grandTeacher = await createNarrator({ name: 'مالك بن أنس' })
    const edge = (fromId: number, related: { id: number; name: string }) =>
      NarratorRelation.create({
        narratorId: fromId,
        direction: 'teacher',
        relatedName: related.name,
        relatedNameNorm: normName(related.name),
        relatedNarratorId: related.id,
        confidence: 1,
        resolutionStatus: 'resolved',
        resolutionMethod: 'manual',
      })
    await edge(student.id, teacher)
    await edge(teacher.id, grandTeacher)

    const res = await client
      .get(`/api/v1/narrators/${student.id}/graph`)
      .qs({ direction: 'teachers', depth: 1 })
    res.assertStatus(200)
    const nodeIds = res.body().nodes.map((n: { id: number }) => n.id)
    assert.includeMembers(nodeIds, [student.id, teacher.id])
    assert.notInclude(nodeIds, grandTeacher.id)
  })
})
