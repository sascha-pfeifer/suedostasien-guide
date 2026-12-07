/** Erzeugt die öffentliche URL eines Dokuments (flache WordPress-Struktur). */
export function pathFor(doc: { _type?: string; slug?: string } | null | undefined): string {
  if (!doc?.slug) return '/'
  if (doc._type === 'category') return `/category/${doc.slug}/`
  // Die Startseite liegt als Seite mit Slug „startseite“ vor, ist aber nur unter / erreichbar
  if (doc._type === 'page' && doc.slug === 'startseite') return '/'
  return `/${doc.slug}/`
}

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://suedostasien-guide.de').replace(/\/$/, '')
