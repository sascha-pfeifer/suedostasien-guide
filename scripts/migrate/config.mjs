/**
 * Feste Vorgaben für den WordPress-Export (Stand 06.12.2026).
 * Quelle: inventar/whitelist-urls.csv + bestätigte Entscheidungen von Sascha.
 *
 * Es wird AUSSCHLIESSLICH exportiert, was hier per WP-ID steht. Nichts wird
 * aus Sitemaps, robots.txt oder Listen-Endpunkten ohne `include=` gelesen.
 */

export const SITE_ORIGIN = 'https://suedostasien-guide.de'
export const SITE_HOSTS = ['suedostasien-guide.de', 'www.suedostasien-guide.de']

/** 15 Beiträge (16 laut Whitelist, /x/ = WP 1126 wird bewusst NICHT exportiert → 410). */
export const POST_IDS = [858, 37, 560, 888, 490, 352, 860, 716, 39, 309, 1, 76, 823, 338, 102]

/**
 * Seiten mit Inhalt (13 laut Whitelist):
 *  - /maler-test-onepager/ (WP 1214) wird NICHT exportiert → 410
 *  - /blog/ (WP 46) ist eine feste Route ohne eigenen Inhalt
 *  - Impressum (10), Datenschutz (3), Cookie-Richtlinie (426) werden NICHT
 *    aus WordPress übernommen, sondern als markierte Platzhalter angelegt
 *    (Sascha pflegt die finalen Rechtstexte selbst).
 */
export const PAGE_IDS = [9, 11, 289, 33, 35, 281, 12, 49]
export const LEGAL_PAGE_IDS = { 10: 'impressum', 3: 'datenschutz', 426: 'cookies' }
export const SKIPPED_IDS = { 1126: '/x/ → 410 (Hack-Artefakt)', 1214: '/maler-test-onepager/ → 410 (Testseite)', 46: '/blog/ → feste Route' }

/** WP-Kategorie-ID → Sanity-Kategorie. Nur die 3 Whitelist-Kategorien. */
export const CATEGORY_MAP = { 8: 'category-thailand', 9: 'category-philippinen', 10: 'category-reisetipps' }

/** Pfade mit noindex (bestätigt). */
export const NOINDEX_PATHS = new Set(['/leben-in-suedostasien/'])

/** Seiten-Typen. */
export const HUB_PATHS = new Set(['/thailand-fur-einsteiger/', '/philippinen-fur-einsteiger/'])
export const HOME_WP_ID = 9

/** 301-Weiterleitungen aus whitelist-redirects.csv – für interne Links. */
export const REDIRECTS = {
  '/zweiter-beitrag-erstellen/': '/suedostasien-packliste-fuer-einsteiger/',
  '/thailand-fuer-anfaenger-die-ersten-schritte-fuer-deine-reise-nach-suedostasien/': '/thailand-fuer-anfaenger/',
  '/remote-work-auf-den-philippinen-arbeiten-zwischen-inseln-und-grossstadt/': '/remote-work-auf-den-philippinen/',
  '/sim-karte-internet-in-suedostasien-tipps-fuer-thailand-und-die-philippinen/': '/sim-karte-internet-thailand-philippinen/',
  '/thailand-oder-philippinen-welches-land-passt-besser-fuer-einsteiger/': '/thailand-oder-philippinen/',
  '/welche-inseln-auf-den-philippineneignen-sich-fuer-einsteiger/': '/welche-inseln-auf-den-philippinen-eignen-sich-fuer-einsteiger/',
  '/was-kostet-thailand-2026-budget-fuer-2-wochen-und-1-monat/': '/was-kostet-thailand-2026/',
  '/remote-work-in-thailand-arbeiten-unter-palmen/': '/remote-work-in-thailand/',
  '/remote-work-in-suedostasien/': '/remote-work-suedostasien/',
  '/datenschutz/': '/privacy-policy/',
  '/startseite/': '/',
}

/** Externe Domains, die ohne Rückfrage als normaler Link übernommen werden. */
export const EXTERNAL_ALLOWLIST = ['auswaertiges-amt.de', 'e-recht24.de', 'policies.google.com', 'cookiedatabase.org']

/** Affiliate-Domains (wie src/lib/affiliate.ts). */
export const AFFILIATE_HOST_PATTERNS = [
  /(^|\.)tpk\.lu$/i, /(^|\.)tp\.media$/i, /(^|\.)amzn\.to$/i, /(^|\.)amazon\.[a-z.]+$/i,
  /(^|\.)klook\.com$/i, /(^|\.)kiwi\.com$/i, /(^|\.)aviasales\.[a-z.]+$/i, /(^|\.)yesim\.(app|tech)$/i,
  /(^|\.)safetywing\.com$/i,
]

/** Medien: harte Regeln (whitelist-relaunch.md, Abschnitt 4). */
export const MEDIA = {
  /** Nur Dateien unter /wp-content/uploads/JJJJ/MM/ mit harmlosen Zeichen und Bild-Endung. */
  urlPattern: /^https:\/\/suedostasien-guide\.de\/wp-content\/uploads\/\d{4}\/\d{2}\/[A-Za-z0-9._-]+\.(jpe?g|png|webp|gif)$/i,
  /** Diese Muster dürfen NIRGENDS im Dateinamen vorkommen (auch nicht mittendrin, z. B. .php_.jpg). */
  forbiddenNameParts: /\.(php\d?|phtml|pht|phar|cgi|pl|sh|js|htaccess|ini|svg|html?|exe|asp|aspx|jsp)(?=[._-]|$)/i,
  /** Bekannte Webshell-Uploads – werden nie angefasst. */
  blockedMediaIds: new Set([1135, 1136, 1137, 1138, 1139]),
  allowedFormats: new Set(['jpeg', 'png', 'webp', 'gif']),
  maxBytes: 15 * 1024 * 1024,
  maxPixels: 40_000_000,
  /** Inhalte, die in einer echten Bilddatei nichts zu suchen haben (Polyglot-Erkennung). */
  // '<svg' und '<html' fehlen bewusst: KI-Bilder (z. B. ChatGPT) tragen im PNG-Chunk „caBX“ einen
  // C2PA-Herkunftsnachweis mit eingebettetem SVG-Logo. Das ist harmlos und fällt bei der
  // Neukodierung ohnehin weg (geprüft am 06.12.2026 an allen 15 PNGs der Seite).
  forbiddenBytePatterns: ['<?php', '<script', 'eval(', 'base64_decode', 'gzinflate', 'system(', 'shell_exec', 'passthru('],
  /** Erlaubte PNG-Chunks; alles andere (unbekannte Container für Fremddaten) → verwerfen. */
  pngChunks: new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'cHRM', 'gAMA', 'iCCP', 'sBIT', 'sRGB', 'cICP', 'mDCv', 'cLLi', 'tEXt', 'zTXt', 'iTXt', 'bKGD', 'hIST', 'pHYs', 'sPLT', 'eXIf', 'tIME', 'caBX']),
  /** Max. Bytes nach dem Bildende (PNG IEND / JPEG EOI), bevor die Datei als Polyglot gilt. */
  maxTrailingBytes: 16,
  /** Neukodierung */
  maxEdge: 2400,
  webpQuality: 82,
}

/** Default-OG-Bild der alten Seite (Media 381) → siteSettings.defaultOgImage. */
export const DEFAULT_OG_MEDIA_ID = 381

/** Muster, die nach dem Export in KEINEM Dokument vorkommen dürfen. */
export const FORBIDDEN_CONTENT_PATTERNS = [
  /goods\/detail/i, /\.php\d?\b/i, /\.phtml\b/i, /base64/i, /eval\(/i, /<script/i, /<iframe/i, /javascript:/i,
  /wp-content\/uploads/i, /\/x\//, /maler-test-onepager/i, /sitemap-\d+\.xml/i,
]
