import type { MetadataRoute } from 'next'
import { FLAGGED_PATHS, getIndexablePaths, isNoindexPath } from '@/config/url-policy'
import { getAllSlugs, getCategorySlugs } from '@/lib/data'
import { siteUrl } from '@/lib/paths'

/**
 * Einzige Sitemap der neuen Website. Enthält nur Whitelist-Pfade bzw. in
 * Sanity veröffentlichte Inhalte – nie noindex-Seiten oder 410-Pfade.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [docs, cats] = await Promise.all([getAllSlugs(), getCategorySlugs()])
  const entries = new Map<string, Date | undefined>()

  for (const p of getIndexablePaths()) entries.set(p, undefined)
  for (const d of docs) {
    const path = `/${d.slug}/`
    if (d.noindex || isNoindexPath(path)) continue
    const flagged = FLAGGED_PATHS[path]
    if (flagged && flagged.action !== 'publish') continue
    entries.set(path, new Date(d._updatedAt))
  }
  for (const c of cats) entries.set(`/category/${c.slug}/`, new Date(c._updatedAt))

  // Pfade, die Sanity noch nicht kennt, nur aufnehmen, wenn Sanity nicht erreichbar ist
  const known = new Set([...docs.map((d) => `/${d.slug}/`), ...cats.map((c) => `/category/${c.slug}/`), '/', '/blog/'])
  return [...entries.entries()]
    .filter(([path]) => docs.length === 0 || known.has(path))
    .map(([path, lastModified]) => ({ url: `${siteUrl}${path}`, lastModified }))
}
