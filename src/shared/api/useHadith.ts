/**
 * TanStack Query hook to fetch a hadith. Keyed by [collection, number]
 * → re-requesting the same number hits cache (infinite staleTime).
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
