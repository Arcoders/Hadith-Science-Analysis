/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'
import { buildOpenApiDocument } from '@sona/contracts'

const AnalyzeController = () => import('#modules/analysis/analyze_controller')
const CollectionsController = () => import('#modules/catalog/collections_controller')
const HadithsController = () => import('#modules/catalog/hadiths_controller')
const NarratorsController = () => import('#modules/narrators/narrators_controller')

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
  })
  .prefix('/api/v1')
