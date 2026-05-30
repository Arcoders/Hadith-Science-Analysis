/**
 * Root de la app: QueryClientProvider (F10) + RouterProvider. Toda la UI vive
 * bajo el Layout con sus 6 rutas hijas.
 */
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { queryClient } from '../shared/api/queryClient'
import { router } from './routes'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
