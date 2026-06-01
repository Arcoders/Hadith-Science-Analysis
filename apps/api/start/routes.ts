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
import { rateLimitConfig } from '#config/ratelimit'
import { buildOpenApiDocument } from '@sona/contracts'

const AnalyzeController = () => import('#modules/analysis/analyze_controller')
const AnalysesController = () => import('#modules/analysis/analyses_controller')
const MultiChainController = () => import('#modules/analysis/multichain_controller')
const DatasetsController = () => import('#modules/analysis/datasets_controller')
const CollectionsController = () => import('#modules/catalog/collections_controller')
const HadithsController = () => import('#modules/catalog/hadiths_controller')
const NarratorsController = () => import('#modules/narrators/narrators_controller')
const AuthController = () => import('#modules/iam/auth_controller')
const AdminController = () => import('#modules/iam/admin_controller')
const AuditController = () => import('#modules/audit/audit_controller')
const ProposalsController = () => import('#modules/editorial/proposals_controller')
const SubProposalsController = () => import('#modules/editorial/sub_proposals_controller')
const RelationsController = () => import('#modules/editorial/relations_controller')
const SearchController = () => import('#modules/search/search_controller')
const StatsController = () => import('#modules/stats/stats_controller')

router.get('/', async () => {
  return { service: 'sona-api', status: 'ok' }
})

router
  .group(() => {
    router.get('/openapi.json', async () => buildOpenApiDocument())
    // CPU-bound — throttled per identity (§6.5/§10.3) so a pathological caller
    // can't saturate a worker; the controllers still do optional auth + persist.
    router
      .post('/analyze', [AnalyzeController, 'handle'])
      .use(middleware.throttle(rateLimitConfig.analyze))
    router
      .post('/analyze/multi', [AnalyzeController, 'multi'])
      .use(middleware.throttle(rateLimitConfig.analyzeMulti))

    // Reproducibility contract (plan §6.1): persisted analyses + dataset version.
    router.get('/datasets/current', [DatasetsController, 'current'])
    router.get('/analyses/:id', [AnalysesController, 'show']).use(middleware.auth())
    router.post('/analyses/:id/reproduce', [AnalysesController, 'reproduce']).use(middleware.auth())
    router.get('/multichain/:id', [MultiChainController, 'show']).use(middleware.auth())
    router
      .post('/multichain/:id/reproduce', [MultiChainController, 'reproduce'])
      .use(middleware.auth())
    router.get('/collections', [CollectionsController, 'index'])
    router.get('/collections/:slug/hadiths/:number', [HadithsController, 'show'])
    router.get('/search/hadiths', [SearchController, 'hadiths'])
    router.get('/narrators', [NarratorsController, 'index'])
    router.get('/narrators/:id', [NarratorsController, 'show'])
    router.get('/narrators/:id/critiques', [NarratorsController, 'critiques'])
    router.get('/narrators/:id/sources', [NarratorsController, 'sources'])
    router.get('/narrators/:id/relations', [NarratorsController, 'relations'])
    router.get('/narrators/:id/graph', [NarratorsController, 'graph'])
    router
      .patch('/narrators/:id', [NarratorsController, 'update'])
      .use([middleware.auth(), middleware.permission({ permissions: ['narrator.update'] })])

    // Soft delete + restore (plan §2.4): never a physical DELETE of a rawi.
    router
      .delete('/narrators/:id', [NarratorsController, 'destroy'])
      .use([middleware.auth(), middleware.permission({ permissions: ['narrator.delete'] })])
    router
      .post('/narrators/:id/restore', [NarratorsController, 'restore'])
      .use([middleware.auth(), middleware.permission({ permissions: ['narrator.delete'] })])

    // Editorial workflow (plan §3.6): propose (contributor) → review/approve (editor)
    router
      .post('/narrators/:id/proposals', [ProposalsController, 'create'])
      .use([middleware.auth(), middleware.permission({ permissions: ['proposal.create'] })])

    // Editorial CRUD of sub-collections (plan §3.1): add/update/remove via proposals
    router
      .post('/narrators/:id/critiques/proposals', [SubProposalsController, 'critiques'])
      .use([middleware.auth(), middleware.permission({ permissions: ['proposal.create'] })])
    router
      .post('/narrators/:id/sources/proposals', [SubProposalsController, 'sources'])
      .use([middleware.auth(), middleware.permission({ permissions: ['proposal.create'] })])
    router
      .post('/narrators/:id/relations/proposals', [SubProposalsController, 'relations'])
      .use([middleware.auth(), middleware.permission({ permissions: ['proposal.create'] })])
    router
      .get('/proposals', [ProposalsController, 'index'])
      .use([middleware.auth(), middleware.permission({ permissions: ['proposal.approve'] })])
    router
      .get('/proposals/:id', [ProposalsController, 'show'])
      .use([middleware.auth(), middleware.permission({ permissions: ['proposal.approve'] })])
    router
      .post('/proposals/:id/approve', [ProposalsController, 'approve'])
      .use([middleware.auth(), middleware.permission({ permissions: ['proposal.approve'] })])
    router
      .post('/proposals/:id/reject', [ProposalsController, 'reject'])
      .use([middleware.auth(), middleware.permission({ permissions: ['proposal.approve'] })])

    // Fuzzy relation resolution review (plan §3.7)
    router
      .get('/relations/suggestions', [RelationsController, 'suggestions'])
      .use([middleware.auth(), middleware.permission({ permissions: ['proposal.approve'] })])
    router
      .post('/relations/:id/resolve', [RelationsController, 'resolve'])
      .use([middleware.auth(), middleware.permission({ permissions: ['proposal.approve'] })])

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
    router
      .get('/admin/stats', [StatsController, 'index'])
      .use([middleware.auth(), middleware.permission({ permissions: ['audit.read'] })])
  })
  .prefix('/api/v1')
