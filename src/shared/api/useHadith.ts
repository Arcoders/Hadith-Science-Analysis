/**
 * Hook de TanStack Query para traer un hadith. Keyed por [collection, number]
 * → re-pedir el mismo número golpea cache (staleTime infinito).
 */
import { useQuery } from '@tanstack/react-query'
import { fetchHadith, type HadithResult } from './hadithApi'

export function useHadithQuery(collection: string, number: number | null, enabled: boolean) {
  return useQuery<HadithResult>({
    queryKey: ['hadith', collection, number],
    queryFn: () => fetchHadith(collection, number!),
    enabled: enabled && number != null && number > 0,
  })
}
