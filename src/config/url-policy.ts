/**
 * Zentrale URL-Regeln für den Relaunch von suedostasien-guide.de.
 *
 * Quelle: inventar/whitelist-urls.csv und inventar/whitelist-redirects.csv
 * (Bestandsaufnahme vom 04.12.2026). Grundregel aus whitelist-relaunch.md:
 * Eine URL ist nur gültig, wenn ihr Pfad hier in der Whitelist oder bei den
 * Redirects steht – oder ein Dokument mit diesem Slug später neu in Sanity
 * angelegt wird. Alles andere bekommt 410 Gone.
 *
 * Diese Datei wird von src/proxy.ts (Statuscodes), der Sitemap und den
 * Seiten-Metadaten (noindex) gelesen. Sie darf keine Node- oder
 * React-Abhängigkeiten haben.
 */

export type RouteKind = 'post' | 'page' | 'legal' | 'category' | 'home' | 'blog'

export interface WhitelistEntry {
  path: string
  kind: RouteKind
  wpId?: number
  note?: string
}

/** 1. Whitelist: 29 Inhalte + 3 Kategorien (ohne die zwei offenen Prüffälle). */
export const WHITELIST: WhitelistEntry[] = [
  // Beiträge (15 + /x/ siehe FLAGGED_PATHS)
  { path: '/beste-reisezeit-suedostasien/', kind: 'post', wpId: 858 },
  { path: '/philippinen-fuer-anfaenger/', kind: 'post', wpId: 37 },
  { path: '/philippinen-kosten-2026/', kind: 'post', wpId: 560 },
  { path: '/reise-kosten-suedostasien-einsteiger/', kind: 'post', wpId: 888 },
  { path: '/remote-work-auf-den-philippinen/', kind: 'post', wpId: 490 },
  { path: '/remote-work-in-thailand/', kind: 'post', wpId: 352 },
  { path: '/sicherheit-gesundheit-suedostasien/', kind: 'post', wpId: 860 },
  { path: '/sim-karte-internet-thailand-philippinen/', kind: 'post', wpId: 716 },
  { path: '/suedostasien-packliste-fuer-einsteiger/', kind: 'post', wpId: 39 },
  { path: '/thailand-fuer-anfaenger/', kind: 'post', wpId: 309 },
  {
    path: '/thailand-fuer-einsteiger/',
    kind: 'post',
    wpId: 1,
    note: 'Beinahe-Dublette zum Hub /thailand-fur-einsteiger/',
  },
  { path: '/thailand-oder-philippinen/', kind: 'post', wpId: 76 },
  { path: '/transport-suedostasien-einsteiger/', kind: 'post', wpId: 823 },
  { path: '/was-kostet-thailand-2026/', kind: 'post', wpId: 338 },
  { path: '/welche-inseln-auf-den-philippinen-eignen-sich-fuer-einsteiger/', kind: 'post', wpId: 102 },

  // Seiten (11 + /leben-in-suedostasien/ und /maler-test-onepager/ siehe FLAGGED_PATHS)
  { path: '/', kind: 'home', wpId: 9 },
  { path: '/blog/', kind: 'blog' },
  { path: '/kontakt/', kind: 'page', wpId: 11 },
  { path: '/philippinen-fur-einsteiger/', kind: 'page', wpId: 33, note: 'Länder-Hub, Slug „fur“ bleibt 1:1' },
  { path: '/reisetipps-suedostasien/', kind: 'page', wpId: 35 },
  { path: '/remote-work-suedostasien/', kind: 'page', wpId: 281 },
  { path: '/thailand-fur-einsteiger/', kind: 'page', wpId: 12, note: 'Länder-Hub, Slug „fur“ bleibt 1:1' },
  { path: '/ueber-mich/', kind: 'page', wpId: 49 },

  // Rechtsseiten
  { path: '/impressum/', kind: 'legal', wpId: 10 },
  { path: '/privacy-policy/', kind: 'legal', wpId: 3 },
  { path: '/cookie-richtlinie-eu/', kind: 'legal', wpId: 426 },

  // Kategorien
  { path: '/category/philippinen/', kind: 'category' },
  { path: '/category/reisetipps/', kind: 'category' },
  { path: '/category/thailand/', kind: 'category' },
]

/**
 * 2. Die drei markierten Pfade aus der Whitelist – hier entscheiden.
 *
 *  - { action: 'gone' }                     → 410 Gone, nicht in der Sitemap
 *  - { action: 'redirect', to: '/ziel/' }   → 301 auf ein Whitelist-Ziel
 *  - { action: 'noindex' }                  → Seite wird ausgeliefert, aber mit
 *                                             noindex und ohne Sitemap-Eintrag
 *  - { action: 'publish' }                  → normale Seite (index, Sitemap)
 *
 * Keiner der drei Pfade steht in whitelist-redirects.csv, deshalb sind die
 * Voreinstellungen die Empfehlungen aus whitelist-relaunch.md.
 */
export type FlaggedAction =
  | { action: 'gone' }
  | { action: 'redirect'; to: string }
  | { action: 'noindex' }
  | { action: 'publish' }

export const FLAGGED_PATHS: Record<string, FlaggedAction & { kind: RouteKind; wpId: number; reason: string }> = {
  '/x/': {
    action: 'gone',
    kind: 'post',
    wpId: 1126,
    reason: 'Vermutlich Hack-Artefakt (Titel „x“, rückdatiert auf 2020, nur iFrame)',
  },
  '/maler-test-onepager/': {
    action: 'gone',
    kind: 'page',
    wpId: 1214,
    reason: 'Leere, themenfremde Testseite vom 16.09.2026',
  },
  '/leben-in-suedostasien/': {
    action: 'noindex',
    kind: 'page',
    wpId: 289,
    reason: 'Nur Platzhalter-Text – bis zur Fertigstellung noindex',
  },
}

/** 3. Weiterleitungen aus whitelist-redirects.csv – alle als 301. */
export const REDIRECTS: Record<string, string> = {
  '/zweiter-beitrag-erstellen/': '/suedostasien-packliste-fuer-einsteiger/',
  '/thailand-fuer-anfaenger-die-ersten-schritte-fuer-deine-reise-nach-suedostasien/': '/thailand-fuer-anfaenger/',
  '/remote-work-auf-den-philippinen-arbeiten-zwischen-inseln-und-grossstadt/': '/remote-work-auf-den-philippinen/',
  '/sim-karte-internet-in-suedostasien-tipps-fuer-thailand-und-die-philippinen/':
    '/sim-karte-internet-thailand-philippinen/',
  '/thailand-oder-philippinen-welches-land-passt-besser-fuer-einsteiger/': '/thailand-oder-philippinen/',
  '/welche-inseln-auf-den-philippineneignen-sich-fuer-einsteiger/':
    '/welche-inseln-auf-den-philippinen-eignen-sich-fuer-einsteiger/',
  '/was-kostet-thailand-2026-budget-fuer-2-wochen-und-1-monat/': '/was-kostet-thailand-2026/',
  '/remote-work-in-thailand-arbeiten-unter-palmen/': '/remote-work-in-thailand/',
  // neu: toter interner Link (heute 404)
  '/remote-work-in-suedostasien/': '/remote-work-suedostasien/',
  // neu: gängige URL (heute 404)
  '/datenschutz/': '/privacy-policy/',
  // Slug der Startseiten-Seite in Sanity – nur unter / erreichbar
  '/startseite/': '/',
  // Alte Yoast-Sitemap auf die neue Next.js-Sitemap
  '/sitemap_index.xml': '/sitemap.xml',
}

/**
 * 4. WordPress-Archive, die (noch) nicht Teil der Whitelist sind.
 * Laut whitelist-relaunch.md werden sie „später nach Schema-Entscheidung
 * weitergeleitet“. Bis dahin: 410. Wer z. B. Tags auf die Blog-Übersicht
 * leiten will, setzt hier { action: 'redirect', to: '/blog/' }.
 */
export const ARCHIVE_RULES: { prefix: string; rule: { action: 'gone' } | { action: 'redirect'; to: string } }[] = [
  { prefix: '/tag/', rule: { action: 'gone' } },
  { prefix: '/author/', rule: { action: 'gone' } },
  { prefix: '/feed/', rule: { action: 'gone' } },
  { prefix: '/comments/', rule: { action: 'gone' } },
  { prefix: '/page/', rule: { action: 'gone' } },
  { prefix: '/blog/page/', rule: { action: 'gone' } },
]

/** 5. Spam- und WordPress-Systempfade → immer 410. */
export const GONE_PATTERNS: RegExp[] = [
  /^\/goods\//i, // ~11.843 Spam-URLs /goods/detail/*
  /^\/sitemap-\d+\.xml$/i, // /sitemap-1.xml … /sitemap-11.xml
  /^\/sitemap-views\.xml$/i,
  /^\/[a-z0-9_-]*-sitemap\d*\.xml$/i, // Yoast: post-sitemap.xml, page-sitemap.xml …
  /^\/wp-sitemap.*\.xml$/i,
  /^\/wp-(admin|content|includes|json|login)/i, // inkl. /wp-content/uploads/*
  /^\/xmlrpc\.php/i,
  /\.(php\d?|phtml|pht|phar|cgi|pl|sh|asp|aspx|env|ini|htaccess)(\/|$)/i,
  /^\/\d{4}\/(\d{2}\/)?(\d{2}\/)?/, // Datumsarchive
  /\/feed\/?$/i, // /…/feed/ an Beiträgen und Kategorien
  /\/(amp|embed|trackback)\/?$/i,
  /^\/category\/[^/]+\/page\//i,
]

/** Query-Parameter auf der Startseite, die nur aus WordPress/Spam stammen → 410. */
export const GONE_QUERY_ON_HOME: RegExp[] = [
  /^goods\//i, // /?goods/detail/* (1.077 URLs aus /?sitemap-views.xml)
  /^sitemap/i, // /?sitemap-NNN.xml
  /^(p|page_id|cat|tag|s|m|author|feed|attachment_id)=/i, // WP-Query-URLs
]

// ---------------------------------------------------------------------------

export function normalizePath(pathname: string): string {
  if (pathname === '/') return '/'
  return pathname.endsWith('/') ? pathname : `${pathname}/`
}

const whitelistMap = new Map(WHITELIST.map((e) => [e.path, e]))

export function getWhitelistEntry(path: string): WhitelistEntry | undefined {
  return whitelistMap.get(normalizePath(path))
}

/** true, wenn der Pfad laut FLAGGED_PATHS mit noindex ausgeliefert wird. */
export function isNoindexPath(path: string): boolean {
  return FLAGGED_PATHS[normalizePath(path)]?.action === 'noindex'
}

/** Pfade, die öffentlich als normale, indexierbare Seite erreichbar sind. */
export function getIndexablePaths(): string[] {
  const flaggedPublished = Object.entries(FLAGGED_PATHS)
    .filter(([, f]) => f.action === 'publish')
    .map(([p]) => p)
  return [...WHITELIST.map((e) => e.path), ...flaggedPublished]
}

/** Pfade, die die App überhaupt rendern darf (inkl. noindex). */
export function getRenderablePaths(): Set<string> {
  const flagged = Object.entries(FLAGGED_PATHS)
    .filter(([, f]) => f.action === 'publish' || f.action === 'noindex')
    .map(([p]) => p)
  return new Set([...WHITELIST.map((e) => e.path), ...flagged])
}

/** Slugs, die nie als Inhalt ausgeliefert werden dürfen (auch wenn sie in Sanity stehen). */
export function getBlockedSlugs(): Set<string> {
  const blocked = Object.entries(FLAGGED_PATHS)
    .filter(([, f]) => f.action === 'gone' || f.action === 'redirect')
    .map(([p]) => p.replace(/\//g, ''))
  return new Set(blocked)
}
