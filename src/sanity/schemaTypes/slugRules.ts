import type { SlugValidationContext, SlugRule } from 'sanity'
import { FLAGGED_PATHS } from '../../config/url-policy'

/**
 * Beiträge, Seiten und Rechtsseiten liegen flach unter /{slug}/ – ein Slug
 * darf deshalb über alle drei Typen nur einmal vorkommen.
 */
export const FLAT_SLUG_TYPES = ['post', 'page', 'legalPage']

/** Slugs, die von festen Routen belegt sind. */
const RESERVED = new Set(['blog', 'category', 'studio', 'api', 'tag', 'author', 'feed', 'goods', 'sitemap', 'wp-admin', 'wp-content'])

export async function isUniqueFlatSlug(slug: string, context: SlugValidationContext) {
  const { document, getClient } = context
  const client = getClient({ apiVersion: '2025-12-01' })
  const id = document?._id.replace(/^drafts\./, '')
  return !(await client.fetch<boolean>(
    `defined(*[_type in $types && slug.current == $slug && !(_id in [$draft, $published])][0]._id)`,
    { types: FLAT_SLUG_TYPES, slug, draft: `drafts.${id}`, published: id },
  ))
}

export function flatSlugValidation(rule: SlugRule) {
  return rule.required().custom((value) => {
    const s = value?.current
    if (!s) return true
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) return 'Nur Kleinbuchstaben, Ziffern und Bindestriche (keine Umlaute).'
    if (RESERVED.has(s)) return `„${s}“ ist für eine feste Route reserviert.`
    const flagged = FLAGGED_PATHS[`/${s}/`]
    if (flagged && (flagged.action === 'gone' || flagged.action === 'redirect'))
      return `/${s}/ ist in src/config/url-policy.ts als „${flagged.action}“ markiert und wird nicht ausgeliefert.`
    return true
  })
}
