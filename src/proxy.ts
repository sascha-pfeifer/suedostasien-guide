/**
 * Proxy (früher „Middleware“, ab Next.js 16 „proxy.ts“).
 *
 * Reihenfolge je Anfrage:
 *   1. Technische Pfade (/_next, /studio, /api, Sitemap, robots, Dateien) → durchlassen
 *   2. Spam-/WordPress-Query auf der Startseite (/?goods/detail/…)       → 410
 *   3. Redirects aus whitelist-redirects.csv                             → 301
 *   4. Markierte Pfade (/x/, /maler-test-onepager/, …) laut Konfiguration → 410 / 301 / noindex
 *   5. WordPress-Archive (/tag/, /author/, …)                            → 410 (oder 301, konfigurierbar)
 *   6. Spam-Muster (/goods/detail/*, /sitemap-N.xml, *.php …)            → 410
 *   7. Whitelist oder in Sanity vorhandener Slug                         → ausliefern (ggf. 301 auf „/“ am Ende)
 *   8. alles andere                                                       → 410
 *
 * Alle Regeln stehen in src/config/url-policy.ts.
 */
import { type NextRequest, NextResponse } from 'next/server'
import {
  ARCHIVE_RULES,
  FLAGGED_PATHS,
  GONE_PATTERNS,
  GONE_QUERY_ON_HOME,
  REDIRECTS,
  getRenderablePaths,
  normalizePath,
} from './config/url-policy'
import { apiVersion, dataset, isSanityConfigured, projectId } from './sanity/env'

const PASSTHROUGH_PREFIXES = ['/_next/', '/studio', '/api/', '/_vercel/', '/.well-known/']
const PASSTHROUGH_EXACT = new Set(['/sitemap.xml', '/robots.txt', '/favicon.ico', '/icon.png', '/apple-icon.png', '/manifest.webmanifest'])
const STATIC_FILE = /^\/[a-z0-9._-]+\.(ico|png|jpe?g|webp|gif|svg|txt|webmanifest|xml)$/i

const RENDERABLE = getRenderablePaths()

// --- Slugs, die nach dem Relaunch neu in Sanity angelegt werden -------------
// Kurzer In-Memory-Cache, damit neue Beiträge ohne Code-Änderung erreichbar sind.
let slugCache: { at: number; paths: Set<string> } | null = null
const SLUG_TTL_MS = 60_000

async function getSanityPaths(): Promise<Set<string>> {
  if (!isSanityConfigured) return new Set()
  if (slugCache && Date.now() - slugCache.at < SLUG_TTL_MS) return slugCache.paths
  const query = `{
    "docs": *[_type in ["post","page","legalPage"] && defined(slug.current)].slug.current,
    "cats": *[_type == "category" && defined(slug.current)].slug.current
  }`
  try {
    const url = `https://${projectId}.apicdn.sanity.io/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(query)}&perspective=published`
    const res = await fetch(url, { signal: AbortSignal.timeout(1500) })
    if (!res.ok) throw new Error(String(res.status))
    const { result } = (await res.json()) as { result: { docs: string[]; cats: string[] } }
    const paths = new Set([...result.docs.map((s) => `/${s}/`), ...result.cats.map((s) => `/category/${s}/`)])
    slugCache = { at: Date.now(), paths }
    return paths
  } catch {
    // Sanity nicht erreichbar: nur die statische Whitelist gilt (lieber kurz 410 für neue Slugs als Spam ausliefern)
    return slugCache?.paths ?? new Set()
  }
}

// --- Antworten ---------------------------------------------------------------

function gone(): NextResponse {
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>410 – Inhalt entfernt</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem;color:#292524"><h1>Diese Seite gibt es nicht mehr</h1><p>Der Inhalt wurde dauerhaft entfernt (Status 410).</p><p><a href="/" style="color:#115e59">Zur Startseite</a> · <a href="/blog/" style="color:#115e59">Zum Blog</a></p></body></html>`
  return new NextResponse(html, {
    status: 410,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  })
}

function redirect301(req: NextRequest, to: string): NextResponse {
  // Location-Header bewusst selbst setzen: NextResponse.redirect() gleicht den
  // Slash am Ende an die Anfrage an und würde /slug/ wieder zu /slug machen.
  return new NextResponse(null, {
    status: 301,
    headers: { Location: new URL(to, req.url).toString(), 'Cache-Control': 'public, max-age=3600' },
  })
}

// --- Proxy -------------------------------------------------------------------

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  const lower = pathname.toLowerCase()

  // 1. Technische Pfade
  if (PASSTHROUGH_PREFIXES.some((p) => lower.startsWith(p)) || PASSTHROUGH_EXACT.has(lower)) {
    return NextResponse.next()
  }

  // 2. Spam-Queries auf der Startseite (/?goods/detail/…, /?sitemap-123.xml, /?p=123)
  if (pathname === '/' && search.length > 1) {
    let q = search.slice(1)
    try {
      q = decodeURIComponent(q)
    } catch {
      /* ungültiges Encoding → roh prüfen */
    }
    if (GONE_QUERY_ON_HOME.some((re) => re.test(q))) return gone()
  }

  // 3. Redirects (Pfade mit und ohne Slash am Ende)
  const withSlash = lower.endsWith('.xml') ? lower : normalizePath(lower)
  const redirectTo = REDIRECTS[withSlash] ?? REDIRECTS[lower]
  if (redirectTo) return redirect301(req, redirectTo)

  // 4. Markierte Pfade
  const flagged = FLAGGED_PATHS[withSlash]
  if (flagged) {
    if (flagged.action === 'gone') return gone()
    if (flagged.action === 'redirect') return redirect301(req, flagged.to)
    // noindex / publish → unten normal ausliefern
  }

  // 5. WordPress-Archive
  const archive = ARCHIVE_RULES.find((a) => withSlash.startsWith(a.prefix))
  if (archive) return archive.rule.action === 'redirect' ? redirect301(req, archive.rule.to) : gone()

  // 6. Spam- und WordPress-Systempfade
  if (GONE_PATTERNS.some((re) => re.test(lower))) return gone()

  // Dateien aus /public (z. B. /logo.svg)
  if (STATIC_FILE.test(pathname)) return NextResponse.next()

  // 7. Erlaubte Inhalte
  let allowed = RENDERABLE.has(withSlash)
  if (!allowed) allowed = (await getSanityPaths()).has(withSlash)
  if (allowed) {
    // 1:1-URLs mit Slash am Ende (wie WordPress); Großschreibung vereinheitlichen
    if (pathname !== withSlash) return redirect301(req, withSlash)
    const res = NextResponse.next()
    if (flagged?.action === 'noindex') res.headers.set('X-Robots-Tag', 'noindex, follow')
    return res
  }

  // 8. Alles andere ist kein Bestand → 410
  return gone()
}

export const config = {
  // Statische Next-Assets und Bildoptimierung nicht durch den Proxy schicken
  matcher: ['/((?!_next/static|_next/image).*)'],
}
