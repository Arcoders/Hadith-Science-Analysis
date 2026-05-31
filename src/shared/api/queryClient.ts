/**
 * Shared QueryClient. Aggressive cache: the hadith API is immutable content
 * (a hadith by number never changes) → infinite staleTime and no refetch on
 * focus. Plan B (persistent idb-keyval) will be evaluated if needed.
 */
import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      gcTime: 1000 * 60 * 60, // 1h in memory
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})
