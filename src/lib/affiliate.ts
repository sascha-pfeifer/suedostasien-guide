/**
 * Zentrale Affiliate-Regeln. Wird vom Frontend UND von den Sanity-Schemas
 * (Validierung) verwendet, deshalb ohne React-/Next-Abhängigkeiten.
 */

/** rel-Attribut, das JEDER Affiliate-Link automatisch bekommt. */
export const AFFILIATE_REL = 'sponsored noopener noreferrer'

/** rel-Attribut für normale externe Links. */
export const EXTERNAL_REL = 'noopener noreferrer'

/** Kennzeichnung direkt am Link (Sternchen) und Tooltip. */
export const AFFILIATE_MARKER = '*'
export const AFFILIATE_MARKER_TITLE = 'Werbelink / Affiliate-Link'

/**
 * Domains bzw. URL-Muster, die als Affiliate gelten (aus whitelist-affiliate.csv).
 * Sicherheitsnetz: Steht so ein Link als normaler externer Link im Text,
 * wird er trotzdem mit rel="sponsored" ausgegeben und löst den Hinweis aus.
 */
const AFFILIATE_PATTERNS: RegExp[] = [
  /(^|\.)tpk\.lu$/i, // Travelpayouts-Kurzlinks (klook., kiwi., aviasales., yesim.)
  /(^|\.)tp\.media$/i, // Travelpayouts-Deeplinks
  /(^|\.)amzn\.to$/i, // Amazon-Kurzlinks
  /(^|\.)klook\.com$/i,
  /(^|\.)kiwi\.com$/i,
  /(^|\.)aviasales\.[a-z.]+$/i,
  /(^|\.)yesim\.(app|tech)$/i,
  /(^|\.)safetywing\.com$/i,
]

const AMAZON_PATTERNS: RegExp[] = [/(^|\.)amzn\.to$/i, /(^|\.)amazon\.[a-z.]+$/i]

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}

export function isAffiliateUrl(url: string | undefined | null): boolean {
  if (!url) return false
  const host = hostOf(url)
  if (!host) return false
  if (AMAZON_PATTERNS.some((p) => p.test(host)) && /tag=|amzn\.to/i.test(url)) return true
  return AFFILIATE_PATTERNS.some((p) => p.test(host))
}

export function isAmazonUrl(url: string | undefined | null): boolean {
  const host = url ? hostOf(url) : null
  return !!host && AMAZON_PATTERNS.some((p) => p.test(host))
}

/**
 * Domains, auf die ein normaler externer Link zeigen darf, ohne dass die
 * Studio-Validierung warnt (aus whitelist-relaunch.md, Abschnitt 4).
 */
export const EXTERNAL_DOMAIN_ALLOWLIST = [
  'auswaertiges-amt.de',
  'e-recht24.de',
  'policies.google.com',
  'cookiedatabase.org',
]

export function isAllowlistedDomain(url: string): boolean {
  const host = hostOf(url)
  if (!host) return false
  return EXTERNAL_DOMAIN_ALLOWLIST.some((d) => host === d || host.endsWith(`.${d}`))
}

/** Erkennt Platzhalter wie „PLATZHALTER_KLOOK_PARTNER_ID“ in Partner-IDs und Texten. */
export function isPlaceholder(value: string | undefined | null): boolean {
  return !value || /PLATZHALTER/i.test(value)
}

/**
 * Baut die endgültige Ziel-URL eines Affiliate-Links.
 * Hat der Partner eine Deeplink-Vorlage (z. B. Travelpayouts) und der Link
 * nutzt sie, werden {partnerId} und {url} ersetzt. Ohne gültige Partner-ID
 * wird die Roh-URL verwendet.
 */
export function buildAffiliateHref(link: {
  url?: string | null
  useDeeplinkTemplate?: boolean | null
  partner?: { partnerId?: string | null; deeplinkTemplate?: string | null } | null
}): string | null {
  const url = link.url ?? null
  if (!url) return null
  const tpl = link.partner?.deeplinkTemplate
  const pid = link.partner?.partnerId
  if (link.useDeeplinkTemplate && tpl && !isPlaceholder(pid) && !isPlaceholder(tpl)) {
    return tpl.replaceAll('{partnerId}', encodeURIComponent(pid!)).replaceAll('{url}', encodeURIComponent(url))
  }
  return url
}
