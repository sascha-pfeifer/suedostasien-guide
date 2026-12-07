import { createClient, type QueryParams } from 'next-sanity'
import { apiVersion, dataset, isSanityConfigured, projectId } from './env'

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
  perspective: 'published',
})

/**
 * Lädt Daten aus Sanity mit ISR-Cache. Revalidierung per Tag über den
 * Webhook /api/revalidate (Tag = Dokumenttyp) oder spätestens nach 1 Stunde.
 */
export async function sanityFetch<T>({
  query,
  params = {},
  tags = [],
  fallback,
}: {
  query: string
  params?: QueryParams
  tags?: string[]
  fallback: T
}): Promise<T> {
  if (!isSanityConfigured) return fallback
  const result = await client.fetch<T>(query, params, {
    next: { revalidate: 3600, tags: ['sanity', ...tags] },
  })
  return result ?? fallback
}
