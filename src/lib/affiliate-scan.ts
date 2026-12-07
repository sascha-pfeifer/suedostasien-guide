import { isAffiliateUrl, isAmazonUrl } from './affiliate'
import type { Body, ResolvedAffiliateLink } from './types'

/**
 * Durchsucht den (aufgelösten) Portable Text nach Affiliate-Links, damit der
 * Hinweis oben im Beitrag und der Amazon-Pflichthinweis automatisch
 * erscheinen. Erfasst auch normale externe Links auf Affiliate-Domains
 * (Sicherheitsnetz).
 */
export function scanAffiliate(body: Body | undefined): { hasAffiliate: boolean; hasAmazon: boolean } {
  let hasAffiliate = false
  let hasAmazon = false

  const checkLink = (l: ResolvedAffiliateLink | null | undefined) => {
    if (!l || l.status === 'disabled') return
    hasAffiliate = true
    if (l.partner?.isAmazon || isAmazonUrl(l.url)) hasAmazon = true
  }
  const checkUrl = (href: unknown) => {
    if (typeof href === 'string' && isAffiliateUrl(href)) {
      hasAffiliate = true
      if (isAmazonUrl(href)) hasAmazon = true
    }
  }

  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk)
    if (!node || typeof node !== 'object') return
    const n = node as Record<string, unknown>
    if (n._type === 'affiliateLinkMark') checkLink(n.link as ResolvedAffiliateLink)
    if (n._type === 'affiliateBox') (n.links as ResolvedAffiliateLink[] | undefined)?.forEach(checkLink)
    if (n._type === 'externalLink') checkUrl(n.href)
    for (const v of Object.values(n)) if (v && typeof v === 'object') walk(v)
  }
  walk(body)
  return { hasAffiliate, hasAmazon }
}
