import { BaseSeeder } from '@adonisjs/lucid/seeders'
import Permission from '#models/permission'
import Role from '#models/role'
import User from '#models/user'

/**
 * Seeds RBAC (plan §7): permissions, the five base roles with their permission
 * maps, and two demo users (admin + viewer) so the gate can be verified both
 * ways. Idempotent — upserts by slug/email and re-syncs the pivots.
 *
 * Dev credentials (local only; change in any real deployment) — all / secret123:
 *   admin@sona.local        (admin   → everything, incl. /admin/*)
 *   editor@sona.local        (editor  → review/approve proposals, audit.read)
 *   contributor@sona.local   (contrib → propose edits; cannot approve)
 *   viewer@sona.local        (viewer  → read-only)
 */
const PERMISSIONS: Record<string, string> = {
  'narrator.create': 'Crear narradores',
  'narrator.update': 'Editar narradores',
  'narrator.delete': 'Eliminar (soft) narradores',
  'hadith.update': 'Editar hadices/isnads',
  'proposal.create': 'Proponer cambios editoriales',
  'proposal.approve': 'Revisar y aprobar propuestas',
  'audit.read': 'Leer el registro de auditoría',
  'user.manage': 'Gestionar usuarios, roles y permisos',
}

const CONTRIBUTOR = ['narrator.create', 'narrator.update', 'proposal.create']
const EDITOR = [
  ...CONTRIBUTOR,
  'narrator.delete',
  'hadith.update',
  'proposal.approve',
  'audit.read',
]
const ADMIN = [...EDITOR, 'user.manage']

const ROLES: { slug: string; name: string; permissions: string[] }[] = [
  { slug: 'viewer', name: 'Lector', permissions: [] },
  { slug: 'contributor', name: 'Colaborador', permissions: CONTRIBUTOR },
  { slug: 'editor', name: 'Muḥaqqiq (Editor)', permissions: EDITOR },
  { slug: 'admin', name: 'Administrador', permissions: ADMIN },
  { slug: 'owner', name: 'Propietario', permissions: Object.keys(PERMISSIONS) },
]

export default class extends BaseSeeder {
  async run() {
    // Permissions
    await Permission.updateOrCreateMany(
      'slug',
      Object.entries(PERMISSIONS).map(([slug, description]) => ({ slug, description }))
    )
    const allPermissions = await Permission.all()
    const permBySlug = new Map(allPermissions.map((p) => [p.slug, p.id]))

    // Roles + their permission pivots
    const roleBySlug = new Map<string, Role>()
    for (const def of ROLES) {
      const role = await Role.updateOrCreate({ slug: def.slug }, { name: def.name })
      await role.related('permissions').sync(def.permissions.map((s) => permBySlug.get(s)!))
      roleBySlug.set(def.slug, role)
    }

    // Demo users
    const admin = await User.updateOrCreate(
      { email: 'admin@sona.local' },
      { fullName: 'Admin SONA', password: 'secret123', isActive: true }
    )
    await admin.related('roles').sync([roleBySlug.get('admin')!.id])

    const viewer = await User.updateOrCreate(
      { email: 'viewer@sona.local' },
      { fullName: 'Viewer SONA', password: 'secret123', isActive: true }
    )
    await viewer.related('roles').sync([roleBySlug.get('viewer')!.id])

    // Editorial demo users — separation of duties (proposes vs approves).
    const contributor = await User.updateOrCreate(
      { email: 'contributor@sona.local' },
      { fullName: 'Contributor SONA', password: 'secret123', isActive: true }
    )
    await contributor.related('roles').sync([roleBySlug.get('contributor')!.id])

    const editor = await User.updateOrCreate(
      { email: 'editor@sona.local' },
      { fullName: 'Editor SONA', password: 'secret123', isActive: true }
    )
    await editor.related('roles').sync([roleBySlug.get('editor')!.id])
  }
}
