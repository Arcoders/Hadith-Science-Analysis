/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import { buildOpenApiDocument } from '@sona/contracts'

const AnalyzeController = () => import('#modules/analysis/analyze_controller')
const CollectionsController = () => import('#modules/catalog/collections_controller')
const HadithsController = () => import('#modules/catalog/hadiths_controller')
const NarratorsController = () => import('#modules/narrators/narrators_controller')
const AuthController = () => import('#modules/iam/auth_controller')
const AdminController = () => import('#modules/iam/admin_controller')
const AuditController = () => import('#modules/audit/audit_controller')

router.get('/', async () => {
  return { service: 'sona-api', status: 'ok' }
})

router
  .group(() => {
    router.get('/openapi.json', async () => buildOpenApiDocument())
    router.post('/analyze', [AnalyzeController, 'handle'])
    router.get('/collections', [CollectionsController, 'index'])
    router.get('/collections/:slug/hadiths/:number', [HadithsController, 'show'])
    router.get('/narrators', [NarratorsController, 'index'])
    router.get('/narrators/:id', [NarratorsController, 'show'])
    router
      .patch('/narrators/:id', [NarratorsController, 'update'])
      .use([middleware.auth(), middleware.permission({ permissions: ['narrator.update'] })])

    // Auth (plan §7)
    router.post('/auth/login', [AuthController, 'login'])
    router.get('/auth/me', [AuthController, 'me']).use(middleware.auth())
    router.post('/auth/logout', [AuthController, 'logout']).use(middleware.auth())

    // Admin — RBAC-gated (auth + permission)
    router
      .get('/admin/ping', [AdminController, 'ping'])
      .use([middleware.auth(), middleware.permission({ permissions: ['user.manage'] })])
    router
      .get('/admin/audit', [AuditController, 'index'])
      .use([middleware.auth(), middleware.permission({ permissions: ['audit.read'] })])
  })
  .prefix('/api/v1')
