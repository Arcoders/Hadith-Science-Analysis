/** Servidor MSW para tests node. Úsese con beforeAll/afterEach/afterAll. */
import { setupServer } from 'msw/node'
import { handlers } from './handlers'

export const server = setupServer(...handlers)
