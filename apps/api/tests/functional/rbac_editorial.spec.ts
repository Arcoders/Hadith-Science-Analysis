import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import { seedRbac, resetDomain, loginAs, createNarrator, USERS } from './_helpers.js'

/**
 * Functional coverage of RBAC + the editorial workflow against a REAL Postgres
 * (plan §9, ADR-009): direct audited edit, propose→review→approve with
 * separation of duties, sub-collection CRUD, and the audit/version trail.
 */
test.group('RBAC + editorial workflow', (group) => {
  group.setup(async () => {
    await resetDomain()
    await seedRbac()
  })
  group.each.setup(() => resetDomain())

  test('viewer cannot PATCH a narrator (403)', async ({ client, assert }) => {
    const narrator = await createNarrator()
    const token = await loginAs(client, USERS.viewer)

    const res = await client
      .patch(`/api/v1/narrators/${narrator.id}`)
      .json({ gradeText: 'ضعيف' })
      .bearerToken(token)

    res.assertStatus(403)
    await narrator.refresh()
    assert.equal(narrator.gradeText, 'ثقة') // unchanged
  })

  test('unauthenticated PATCH is rejected (401)', async ({ client }) => {
    const narrator = await createNarrator()
    const res = await client.patch(`/api/v1/narrators/${narrator.id}`).json({ gradeText: 'x' })
    res.assertStatus(401)
  })

  test('editor PATCH is applied, audited and versioned', async ({ client, assert }) => {
    const narrator = await createNarrator()
    const token = await loginAs(client, USERS.editor)

    const res = await client
      .patch(`/api/v1/narrators/${narrator.id}`)
      .json({ gradeValue: 0.5, reason: 'recalibración' })
      .bearerToken(token)

    res.assertStatus(200)
    await narrator.refresh()
    assert.equal(narrator.gradeValue, 0.5)

    const log = await db
      .from('audit_logs')
      .where('entity_type', 'narrator')
      .where('entity_id', String(narrator.id))
      .first()
    assert.isNotNull(log)
    assert.equal(log.action, 'narrator.update')
    assert.equal(log.reason, 'recalibración')

    const version = await db
      .from('entity_versions')
      .where('entity_type', 'narrator')
      .where('entity_id', String(narrator.id))
      .first()
    assert.isNotNull(version)
    assert.isNull(version.valid_to) // current open interval
  })

  test('contributor proposes; only an editor can approve', async ({ client, assert }) => {
    const narrator = await createNarrator()
    const contribToken = await loginAs(client, USERS.contributor)
    const editorToken = await loginAs(client, USERS.editor)

    const proposal = await client
      .post(`/api/v1/narrators/${narrator.id}/proposals`)
      .json({ payload: { gradeText: 'ضعيف' }, reason: 'جرح' })
      .bearerToken(contribToken)
    proposal.assertStatus(201)
    const proposalId = proposal.body().id

    // separation of duties: the contributor cannot approve their own proposal
    const denied = await client
      .post(`/api/v1/proposals/${proposalId}/approve`)
      .bearerToken(contribToken)
    denied.assertStatus(403)

    const approved = await client
      .post(`/api/v1/proposals/${proposalId}/approve`)
      .json({ note: 'ok' })
      .bearerToken(editorToken)
    approved.assertStatus(200)

    await narrator.refresh()
    assert.equal(narrator.gradeText, 'ضعيف')

    const reloaded = await client.get(`/api/v1/proposals/${proposalId}`).bearerToken(editorToken)
    assert.equal(reloaded.body().status, 'approved')
  })

  test('sub-collection: add a critique via proposal → approve → listed', async ({
    client,
    assert,
  }) => {
    const narrator = await createNarrator()
    const contribToken = await loginAs(client, USERS.contributor)
    const editorToken = await loginAs(client, USERS.editor)

    const proposal = await client
      .post(`/api/v1/narrators/${narrator.id}/critiques/proposals`)
      .json({ op: 'add', data: { scholar: 'الذهبي', opinion: 'ثقة حافظ', grade: 0.9 } })
      .bearerToken(contribToken)
    proposal.assertStatus(201)

    const approved = await client
      .post(`/api/v1/proposals/${proposal.body().id}/approve`)
      .bearerToken(editorToken)
    approved.assertStatus(200)
    assert.equal(approved.body().applied.action, 'critique.add')

    const list = await client.get(`/api/v1/narrators/${narrator.id}/critiques`)
    assert.lengthOf(list.body(), 1)
    assert.equal(list.body()[0].scholar, 'الذهبي')

    const audited = await db
      .from('audit_logs')
      .where('action', 'critique.add')
      .where('entity_type', 'narrator_critique')
      .first()
    assert.isNotNull(audited)
  })

  test('sub-collection: a target from another narrator is rejected (422)', async ({ client }) => {
    const narratorA = await createNarrator({ name: 'سفيان الثوري' })
    const narratorB = await createNarrator({ name: 'شعبة بن الحجاج' })
    const contribToken = await loginAs(client, USERS.contributor)
    const editorToken = await loginAs(client, USERS.editor)

    // create a critique on A
    const addA = await client
      .post(`/api/v1/narrators/${narratorA.id}/critiques/proposals`)
      .json({ op: 'add', data: { scholar: 'ابن معين' } })
      .bearerToken(contribToken)
    const approveA = await client
      .post(`/api/v1/proposals/${addA.body().id}/approve`)
      .bearerToken(editorToken)
    const critiqueId = approveA.body().applied.entityId

    // try to edit A's critique through B's endpoint → ownership guard
    const cross = await client
      .post(`/api/v1/narrators/${narratorB.id}/critiques/proposals`)
      .json({ op: 'update', targetId: Number(critiqueId), data: { opinion: 'تغيير' } })
      .bearerToken(contribToken)
    cross.assertStatus(422)
  })
})
