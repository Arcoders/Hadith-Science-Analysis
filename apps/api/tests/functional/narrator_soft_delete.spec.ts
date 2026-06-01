import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import {
  seedRbac,
  seedAnalysisRefs,
  resetDomain,
  loginAs,
  createNarrator,
  USERS,
} from './_helpers.js'

/**
 * Narrator soft delete (plan §2.4: a rawi is never physically removed). A delete
 * sets `deleted_at` — the row survives and is restorable — and the narrator
 * disappears from reads, the list, and the engine corpus. Both delete and
 * restore are audited and bump the corpus version (invalidating the engine cache
 * so the next analysis reflects the change).
 */
const ISNAD_WITH = (name: string) => `حدثنا ${name} عن نافع عن ابن عمر`

/** gradeText of the matched (known) narrator whose name contains `part`. */
function matchedGrade(
  body: { links: { student: any; teacher: any }[] },
  part: string
): string | null {
  for (const link of body.links) {
    for (const n of [link.student, link.teacher]) {
      if (n && typeof n.name === 'string' && n.name.includes(part) && !n.__unknown) {
        return n.gradeText as string
      }
    }
  }
  return null
}

test.group('Narrator soft delete', (group) => {
  group.setup(async () => {
    await resetDomain()
    await seedRbac()
  })
  group.each.setup(async () => {
    await resetDomain()
    await seedAnalysisRefs()
  })

  test('a delete hides the narrator from reads but keeps the row', async ({ client, assert }) => {
    const token = await loginAs(client, USERS.editor)
    const narrator = await createNarrator({ name: 'سعيد بن المسيب' })

    const del = await client
      .delete(`/api/v1/narrators/${narrator.id}`)
      .json({ reason: 'duplicado' })
      .bearerToken(token)
    del.assertStatus(200)

    // Gone from show + list…
    const show = await client.get(`/api/v1/narrators/${narrator.id}`).bearerToken(token)
    show.assertStatus(404)
    const list = await client.get('/api/v1/narrators').bearerToken(token)
    const ids = (list.body().data as { id: number }[]).map((n) => n.id)
    assert.notInclude(ids, narrator.id)

    // …but the physical row survives, flagged with deleted_at (never a hard DELETE).
    const { rows } = await db.rawQuery('SELECT deleted_at FROM narrators WHERE id = ?', [
      narrator.id,
    ])
    assert.lengthOf(rows, 1)
    assert.isNotNull(rows[0].deleted_at)
  })

  test('a soft-deleted narrator drops out of analysis (engine cache invalidated)', async ({
    client,
    assert,
  }) => {
    const token = await loginAs(client, USERS.editor)
    const narrator = await createNarrator({
      name: 'محمد بن الاختبار',
      gradeText: 'ثقة',
      gradeValue: 0.9,
    })
    const isnad = ISNAD_WITH('محمد بن الاختبار')

    // Prime: this edit's after-commit invalidation forces the next analysis to
    // load the corpus WITH our narrator, regardless of earlier cached state.
    await client
      .patch(`/api/v1/narrators/${narrator.id}`)
      .json({ city: 'المدينة', reason: 'prime' })
      .bearerToken(token)
    const before = await client.post('/api/v1/analyze').json({ isnad }).bearerToken(token)
    assert.equal(matchedGrade(before.body(), 'محمد بن الاختبار'), 'ثقة')

    // Trash it → the next analysis must no longer resolve this rawi.
    await client.delete(`/api/v1/narrators/${narrator.id}`).bearerToken(token)
    const after = await client.post('/api/v1/analyze').json({ isnad }).bearerToken(token)
    assert.isNull(matchedGrade(after.body(), 'محمد بن الاختبار'))
  })

  test('restore brings a trashed narrator back', async ({ client, assert }) => {
    const token = await loginAs(client, USERS.editor)
    const narrator = await createNarrator()

    await client.delete(`/api/v1/narrators/${narrator.id}`).bearerToken(token)

    const restored = await client
      .post(`/api/v1/narrators/${narrator.id}/restore`)
      .json({ reason: 'borrado por error' })
      .bearerToken(token)
    restored.assertStatus(200)
    assert.isNull(restored.body().deletedAt)

    const show = await client.get(`/api/v1/narrators/${narrator.id}`).bearerToken(token)
    show.assertStatus(200)
  })

  test('delete and restore each bump the corpus version', async ({ client, assert }) => {
    const token = await loginAs(client, USERS.editor)
    const narrator = await createNarrator()

    await client.delete(`/api/v1/narrators/${narrator.id}`).bearerToken(token)
    let current = await client.get('/api/v1/datasets/current')
    assert.equal(current.body().versionLabel, 'v1.1')

    await client.post(`/api/v1/narrators/${narrator.id}/restore`).bearerToken(token)
    current = await client.get('/api/v1/datasets/current')
    assert.equal(current.body().versionLabel, 'v1.2')
  })

  test('restoring a live (non-deleted) narrator 404s', async ({ client }) => {
    const token = await loginAs(client, USERS.editor)
    const narrator = await createNarrator()

    const res = await client.post(`/api/v1/narrators/${narrator.id}/restore`).bearerToken(token)
    res.assertStatus(404)
  })

  test('deleting twice 404s the second time (idempotent on the live set)', async ({ client }) => {
    const token = await loginAs(client, USERS.editor)
    const narrator = await createNarrator()

    await client.delete(`/api/v1/narrators/${narrator.id}`).bearerToken(token)
    const second = await client.delete(`/api/v1/narrators/${narrator.id}`).bearerToken(token)
    second.assertStatus(404)
  })

  test('a contributor lacks narrator.delete (403)', async ({ client }) => {
    const editorToken = await loginAs(client, USERS.editor)
    const narrator = await createNarrator()

    const contribToken = await loginAs(client, USERS.contributor)
    const res = await client.delete(`/api/v1/narrators/${narrator.id}`).bearerToken(contribToken)
    res.assertStatus(403)

    // …and the narrator is untouched (still live for the editor).
    const show = await client.get(`/api/v1/narrators/${narrator.id}`).bearerToken(editorToken)
    show.assertStatus(200)
  })
})
