import type { ApiClient } from '@japa/api-client'
import db from '@adonisjs/lucid/services/db'
import { normName, normText, DEFAULT_PROFILE } from '@sona/engine'
import Permission from '#models/permission'
import Role from '#models/role'
import User from '#models/user'
import Narrator from '#models/narrator'
import Collection from '#models/collection'
import Hadith from '#models/hadith'
import DatasetVersion from '#models/dataset_version'
import CalibrationProfile from '#models/calibration_profile'
import { ENGINE_VERSION } from '#modules/analysis/versioning'

/**
 * Shared fixtures for the functional suite (plan §9, ADR-009: real Postgres, no
 * mocks). RBAC is seeded once per group; domain tables are truncated between
 * tests so each starts clean. Test users mirror the separation of duties.
 */

export const TEST_PASSWORD = 'secret123'
export const USERS = {
  editor: 'editor@test.local',
  contributor: 'contributor@test.local',
  viewer: 'viewer@test.local',
} as const

const ALL_PERMISSIONS = [
  'narrator.create',
  'narrator.update',
  'narrator.delete',
  'hadith.update',
  'proposal.create',
  'proposal.approve',
  'audit.read',
  'user.manage',
]
const CONTRIBUTOR = ['narrator.create', 'narrator.update', 'proposal.create']
const EDITOR = [
  ...CONTRIBUTOR,
  'narrator.delete',
  'hadith.update',
  'proposal.approve',
  'audit.read',
]

/** Idempotent: permissions + the three role/user pairs (viewer/contributor/editor). */
export async function seedRbac(): Promise<void> {
  await Permission.updateOrCreateMany(
    'slug',
    ALL_PERMISSIONS.map((slug) => ({ slug, description: slug }))
  )
  const perms = await Permission.all()
  const idBySlug = new Map(perms.map((p) => [p.slug, p.id]))

  const roleDefs: { slug: string; perms: string[] }[] = [
    { slug: 'viewer', perms: [] },
    { slug: 'contributor', perms: CONTRIBUTOR },
    { slug: 'editor', perms: EDITOR },
  ]
  const roleBySlug = new Map<string, Role>()
  for (const def of roleDefs) {
    const role = await Role.updateOrCreate({ slug: def.slug }, { name: def.slug })
    await role.related('permissions').sync(def.perms.map((s) => idBySlug.get(s)!))
    roleBySlug.set(def.slug, role)
  }
  for (const [slug, email] of Object.entries(USERS)) {
    const user = await User.updateOrCreate(
      { email },
      { fullName: slug, password: TEST_PASSWORD, isActive: true }
    )
    await user.related('roles').sync([roleBySlug.get(slug)!.id])
  }
}

/** Idempotent reference data for the reproducibility contract (§6.1). */
export async function seedAnalysisRefs(): Promise<void> {
  await DatasetVersion.updateOrCreate(
    { versionLabel: 'v1.0' },
    { snapshotMetadata: { note: 'test corpus' } }
  )
  await CalibrationProfile.updateOrCreate(
    { name: 'default' },
    {
      weights: DEFAULT_PROFILE.weights,
      thresholds: DEFAULT_PROFILE.thresholds,
      engineVersion: ENGINE_VERSION,
      isDefault: true,
    }
  )
}

/** Refreshes the dashboard materialized views (so KPIs reflect seeded fixtures). */
export async function refreshStats(): Promise<void> {
  await db.rawQuery('REFRESH MATERIALIZED VIEW mv_corpus_kpis')
  await db.rawQuery('REFRESH MATERIALIZED VIEW mv_narrator_stats')
}

/**
 * Tables truncated between tests; auth (users/roles/permissions) is preserved.
 * Reference data (calibration_profiles, dataset_versions) IS reset too — editorial
 * mutations bump dataset_versions, so each test re-seeds a clean v1.0 baseline via
 * `seedAnalysisRefs()`.
 */
const DOMAIN_TABLES = [
  'rate_limits',
  'corroboration_links',
  'multi_chain_analyses',
  'analyses',
  'audit_logs',
  'entity_versions',
  'change_proposals',
  'narrator_critiques',
  'narrator_sources',
  'narrator_relations',
  'hadiths',
  'narrators',
  'collections',
  'calibration_profiles',
  'dataset_versions',
  'auth_access_tokens',
]
export async function resetDomain(): Promise<void> {
  await db.rawQuery(`TRUNCATE TABLE ${DOMAIN_TABLES.join(', ')} RESTART IDENTITY CASCADE`)
}

/** Logs a test user in and returns the bearer token. */
export async function loginAs(client: ApiClient, email: string): Promise<string> {
  const res = await client.post('/api/v1/auth/login').json({ email, password: TEST_PASSWORD })
  return res.body().token as string
}

export async function createNarrator(attrs: Partial<Narrator> = {}): Promise<Narrator> {
  const name = (attrs.name as string) ?? 'مالك بن أنس'
  return Narrator.create({
    name,
    nameNorm: normName(name),
    layer: 3,
    gradeText: 'ثقة',
    gradeValue: 0.9,
    ...attrs,
  })
}

export async function createCollection(slug = 'bukhari'): Promise<Collection> {
  return Collection.create({
    slug,
    nameAr: 'صحيح البخاري',
    nameEn: 'Sahih al-Bukhari',
    totalCount: 1,
  })
}

/** A hadith with its FTS columns populated by the engine normalizer (ADR-013). */
export async function createHadith(
  collectionId: number,
  numberInCollection: number,
  matnText: string,
  isnadText = ''
): Promise<Hadith> {
  return Hadith.create({
    collectionId,
    numberInCollection,
    matnText,
    isnadText,
    fullText: `${isnadText} ${matnText}`.trim(),
    matnNorm: normText(matnText),
    isnadNorm: normText(isnadText),
  })
}
