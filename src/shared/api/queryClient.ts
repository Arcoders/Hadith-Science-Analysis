/**
 * QueryClient compartido. Cache agresivo: el API de hadith es contenido
 * inmutable (un hadith por número nunca cambia) → staleTime infinito y sin
 * refetch en focus. Plan B (idb-keyval persistente) se evaluará si hace falta.
 */
import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      gcTime: 1000 * 60 * 60, // 1h en memoria
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})
