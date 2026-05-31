/** MSW server for node tests. Use with beforeAll/afterEach/afterAll. */
import { setupServer } from 'msw/node'
import { handlers } from './handlers'

export const server = setupServer(...handlers)
