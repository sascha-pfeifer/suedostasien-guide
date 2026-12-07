#!/usr/bin/env node
/**
 * Sicherer Export der Whitelist-Inhalte aus WordPress → Sanity-Import-Paket.
 *
 *   npm run seed:build          # Basis-Seed (Partner, Affiliate-Links, Kategorien, Rechtsseiten …)
 *   npm run migrate:export      # dieses Skript
 *   npm run migrate:verify      # Prüfung des Ergebnisses (läuft am Ende automatisch mit)
 *
 * Ergebnis in seed/import/:
 *   relaunch-import.ndjson   alle Dokumente inkl. Inhalte, Bilder als _sanityAsset (lokale Dateien)
 *   assets/                  neu kodierte Bilder (WebP, ohne Metadaten)
 *   bericht.md / bericht.json
 *
 * Grundsätze (whitelist-relaunch.md, Abschnitt 4):
 *  - Nur WP-IDs aus scripts/migrate/config.mjs werden abgefragt (REST-API mit include=).
 *  - Nur Bilder, die ein exportierter Inhalt tatsächlich nutzt (Beitragsbild,
 *    Bild im Inhalt) + das Standard-Social-Media-Bild. Nie der Uploads-Ordner.
 *  - Jede Bilddatei: URL-/Namensprüfung, Content-Type, Magic Bytes, Polyglot-Scan,
 *    Dekodierung mit sharp, Neukodierung als WebP (entfernt EXIF und angehängte Daten),
 *    Ausgabe erneut geprüft. Wer durchfällt, wird verworfen und im Bericht genannt.
 *  - HTML → Portable Text per Allowlist; kein HTML, kein Script, kein iFrame.
 *  - Bricht ab, wenn eine Erwartung nicht stimmt (z. B. Slug weicht von der Whitelist ab).
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { parseHTML } from 'linkedom'
import sharp from 'sharp'
import * as C from './config.mjs'
import { htmlToPortableText, htmlToText } from './html-to-portable-text.mjs'
import { verifyPackage } from './verify.mjs'
import { processImageBuffer, cleanBase, creditFor } from './image-safety.mjs'

const ROOT = resolve(process.cwd())
const BASE_SEED = join(ROOT, 'seed/relaunch-seed.ndjson')
const OUT_DIR = join(ROOT, 'seed/import')
const ASSET_DIR = join(OUT_DIR, 'assets')
const UA = 'suedostasien-guide-relaunch-export/1.0 (Website-Umzug, eigener Inhalt)'
const DELAY_MS = 400
// Nur für den Offline-Test (scripts/migrate/test/): lokaler Mock-Server statt Live-Seite.
const TEST_ORIGIN = process.env.WP_EXPORT_TEST_ORIGIN
if (TEST_ORIGIN && !/^http:\/\/127\.0\.0\.1:\d+$/.test(TEST_ORIGIN)) throw new Error('WP_EXPORT_TEST_ORIGIN nur für 127.0.0.1')
const FETCH_ORIGIN = TEST_ORIGIN ?? C.SITE_ORIGIN
const fetchUrl = (u) => u.replace(C.SITE_ORIGIN, FETCH_ORIGIN)
const now = new Date().toISOString()

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const sha = (b) => createHash('sha256').update(b).digest('hex')
const parse = (html) => parseHTML(html).document

// ---------------------------------------------------------------------------
const report = { startedAt: now, docs: {}, images: {}, rejectedImages: [], global: [] }
function log(docKey, level, message) {
  const list = docKey ? (report.docs[docKey] ??= { notes: [] }).notes : report.global
  list.push({ level, message })
  if (level === 'security' || level === 'error') console.warn(`  [${level}] ${docKey ?? ''} ${message}`)
}

async function getJson(path) {
  await sleep(DELAY_MS)
  const url = `${FETCH_ORIGIN}${path}`
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, redirect: 'error' })
  if (!res.ok) throw new Error(`${res.status} bei ${url}`)
  const ct = res.headers.get('content-type') ?? ''
  if (!ct.includes('application/json')) throw new Error(`Kein JSON (${ct}) bei ${url}`)
  return res.json()
}

// ---------------------------------------------------------------------------
// 1. Basis-Seed laden (Hüllen mit erwarteten Slugs, Affiliate-Links, Kategorien)
if (!existsSync(BASE_SEED)) throw new Error('seed/relaunch-seed.ndjson fehlt – zuerst `npm run seed:build` ausführen.')
const base = readFileSync(BASE_SEED, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const byId = new Map(base.map((d) => [d._id, d]))
const affByLegacyUrl = new Map(base.filter((d) => d._type === 'affiliateLink').map((d) => [d.legacyUrl, d]))

// Pfad → Dokument-ID (für interne Links)
const pathIndex = new Map()
for (const d of base) {
  if (d._type === 'category') pathIndex.set(`/category/${d.slug.current}/`, d._id)
  else if (d.legacy?.originalPath) pathIndex.set(d.legacy.originalPath, d._id)
}

// ---------------------------------------------------------------------------
// 2. Inhalte abrufen – ausschließlich per include=<Whitelist-IDs>
console.log('Rufe Whitelist-Inhalte per REST-API ab …')
const FIELDS = 'id,slug,status,type,link,date_gmt,modified_gmt,title,content,excerpt,featured_media,categories,yoast_head_json'
const posts = await getJson(`/wp-json/wp/v2/posts?include=${C.POST_IDS.join(',')}&per_page=100&_fields=${FIELDS}`)
const pages = await getJson(`/wp-json/wp/v2/pages?include=${C.PAGE_IDS.join(',')}&per_page=100&_fields=${FIELDS}`)
const cats = await getJson(`/wp-json/wp/v2/categories?include=${Object.keys(C.CATEGORY_MAP).join(',')}&_fields=id,slug,name,description,yoast_head_json`)

const expect = (cond, msg) => { if (!cond) throw new Error(`ABBRUCH: ${msg}`) }
expect(posts.length === C.POST_IDS.length, `erwartet ${C.POST_IDS.length} Beiträge, erhalten ${posts.length}`)
expect(pages.length === C.PAGE_IDS.length, `erwartet ${C.PAGE_IDS.length} Seiten, erhalten ${pages.length}`)
for (const d of [...posts, ...pages]) {
  expect(!C.SKIPPED_IDS[d.id], `ausgeschlossene ID ${d.id} in der Antwort`)
  expect(d.status === 'publish', `WP ${d.id} ist nicht veröffentlicht (${d.status})`)
}

const docIdFor = (d) => `${d.type === 'post' ? 'post' : 'page'}-wp${d.id}`
for (const d of [...posts, ...pages]) {
  const hull = byId.get(docIdFor(d))
  expect(hull, `keine Hülle für WP ${d.id} im Basis-Seed`)
  const expectedSlug = d.id === C.HOME_WP_ID ? 'startseite' : hull.slug.current
  expect(d.slug === expectedSlug, `Slug von WP ${d.id} ist „${d.slug}“, Whitelist erwartet „${expectedSlug}“`)
}

// ---------------------------------------------------------------------------
// 3. Genutzte Medien ermitteln
const usedMedia = new Map() // id → Set(docKeys)
const use = (id, who) => { if (id) (usedMedia.get(id) ?? usedMedia.set(id, new Set()).get(id)).add(who) }
const contentImgs = new Map() // docKey → [{src, mediaId}]
for (const d of [...posts, ...pages]) {
  const k = docIdFor(d)
  use(d.featured_media, k)
  const dom = parse(`<body>${d.content.rendered}</body>`)
  for (const img of dom.getElementsByTagName('img')) {
    const m = (img.getAttribute('class') ?? '').match(/wp-image-(\d+)/)
    if (m) use(Number(m[1]), k)
  }
}
use(C.DEFAULT_OG_MEDIA_ID, 'siteSettings')
for (const id of C.MEDIA.blockedMediaIds) if (usedMedia.has(id)) { log(null, 'security', `Gesperrte Media-ID ${id} wird referenziert – ignoriert`); usedMedia.delete(id) }

const mediaList = await getJson(`/wp-json/wp/v2/media?include=${[...usedMedia.keys()].join(',')}&per_page=100&_fields=id,source_url,mime_type,alt_text,caption,title`)
const mediaById = new Map(mediaList.map((m) => [m.id, m]))

// ---------------------------------------------------------------------------
// 4. Bilder sicher laden, prüfen und neu kodieren
rmSync(OUT_DIR, { recursive: true, force: true })
mkdirSync(ASSET_DIR, { recursive: true })

const assets = new Map() // mediaId → { file, alt, credit }
console.log(`Prüfe und kodiere ${usedMedia.size} genutzte Bilder …`)
for (const [id, who] of usedMedia) {
  const m = mediaById.get(id)
  const entry = { mediaId: id, usedBy: [...who] }
  if (!m) { report.rejectedImages.push({ ...entry, reasons: ['Media-ID nicht gefunden'] }); continue }
  entry.source = m.source_url
  const name = m.source_url.split('/').pop()
  const pre = []
  if (!C.MEDIA.urlPattern.test(m.source_url)) pre.push('URL außerhalb /wp-content/uploads/JJJJ/MM/ oder unerlaubte Zeichen')
  if (C.MEDIA.forbiddenNameParts.test(name)) pre.push('verbotene Endung im Dateinamen')
  if (!/^image\/(jpeg|png|webp|gif)$/.test(m.mime_type)) pre.push(`MIME laut WordPress: ${m.mime_type}`)
  if (pre.length) { report.rejectedImages.push({ ...entry, reasons: pre }); log(null, 'security', `Bild ${id} verworfen: ${pre.join('; ')}`); continue }

  await sleep(DELAY_MS)
  const res = await fetch(fetchUrl(m.source_url), { headers: { 'User-Agent': UA }, redirect: 'error' })
  if (!res.ok) { report.rejectedImages.push({ ...entry, reasons: [`HTTP ${res.status}`] }); continue }
  const buf = Buffer.from(await res.arrayBuffer())
  const r = await processImageBuffer(buf, { name, contentType: res.headers.get('content-type') })
  if (!r.ok) { report.rejectedImages.push({ ...entry, reasons: r.reasons }); log(null, 'security', `Bild ${id} verworfen: ${r.reasons.join('; ')}`); continue }
  const file = join(ASSET_DIR, `wp${id}-${cleanBase(name)}.webp`)
  writeFileSync(file, r.data)
  assets.set(id, { file, alt: (m.alt_text ?? '').trim(), credit: creditFor(name) })
  report.images[id] = {
    ...entry, file: file.slice(ROOT.length + 1), inFormat: r.inFormat, in: `${r.inWidth}×${r.inHeight}`, out: `${r.width}×${r.height}`,
    bytesIn: buf.length, bytesOut: r.data.length, sha256In: sha(buf), sha256Out: sha(r.data),
    ...(r.info?.length ? { info: r.info } : {}),
  }
  console.log(`  ✓ ${id} ${name} → ${r.width}×${r.height} WebP (${Math.round(r.data.length / 1024)} KB)`)
}

function figureFor(mediaId, { alt, caption, docKey, docTitle }) {
  const a = assets.get(mediaId)
  if (!a) { log(docKey, 'warn', `Bild ${mediaId} nicht verfügbar (verworfen oder fehlt) – Block ausgelassen`); return null }
  let altText = (alt || a.alt || '').trim()
  if (altText.length < 5) {
    altText = `${docTitle} – Bild`
    log(docKey, 'todo', `Alt-Text fehlte bei Bild ${mediaId} – vorläufig „${altText}“, bitte im Studio verbessern`)
  }
  return {
    _type: 'figure',
    _sanityAsset: `image@${pathToFileURL(a.file).href}`,
    alt: altText,
    ...(caption ? { caption } : {}),
    ...(a.credit ? { credit: a.credit } : {}),
    reviewed: false,
  }
}

// ---------------------------------------------------------------------------
// 5. Links auflösen
function makeResolveLink(docKey) {
  return (href) => {
    if (!href || href.startsWith('#')) return { kind: 'drop', reason: 'leerer Link / Sprungmarke' }
    let u
    try { u = new URL(href, C.SITE_ORIGIN) } catch { return { kind: 'drop', reason: 'ungültige URL' } }
    if (u.protocol === 'mailto:') return { kind: 'external', href: `mailto:${u.pathname}` }
    if (!['https:', 'http:'].includes(u.protocol)) { log(docKey, 'security', `Link mit Protokoll ${u.protocol} entfernt`); return { kind: 'drop', reason: `Protokoll ${u.protocol}` } }

    if (C.SITE_HOSTS.includes(u.hostname)) {
      let p = u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`
      if (/^\/wp-(content|admin|includes|json)/i.test(p) || /\.(php|xml)/i.test(p)) return { kind: 'drop', reason: 'WordPress-Systempfad' }
      const target = C.REDIRECTS[p] ?? p
      if (target !== p) log(docKey, 'info', `Interner Link ${p} → ${target} (alter Slug umgeschrieben)`)
      if (target === '/blog/') return { kind: 'external', href: `${C.SITE_ORIGIN}/blog/` }
      const ref = target === '/' ? `page-wp${C.HOME_WP_ID}` : pathIndex.get(target)
      if (!ref) return { kind: 'drop', reason: `Ziel ${target} ist nicht in der Whitelist` }
      return { kind: 'internal', ref, ...(u.hash ? { anchor: u.hash.slice(1) } : {}) }
    }

    if (C.AFFILIATE_HOST_PATTERNS.some((p) => p.test(u.hostname))) {
      const link = affByLegacyUrl.get(href) ?? affByLegacyUrl.get(u.href)
      if (!link) { log(docKey, 'todo', `Affiliate-URL ohne Eintrag in whitelist-affiliate.csv: ${href} – Link entfernt`); return { kind: 'drop', reason: 'unbekannter Affiliate-Link' } }
      return { kind: 'affiliate', ref: link._id, label: link.label }
    }

    const allow = C.EXTERNAL_ALLOWLIST.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`))
    if (!allow) log(docKey, 'todo', `Externe Domain nicht auf der Allowlist, bitte prüfen: ${u.hostname}`)
    return { kind: 'external', href: u.href }
  }
}

// ---------------------------------------------------------------------------
// 6. Dokumente bauen
const cleanTitle = (t) => (t ?? '').replace(/\s*[-–|]\s*🌴.*$/u, '').replace(/\s*%\s*$/, '').trim()
const decode = (s) => htmlToText(s ?? '', parse)
const out = new Map(base.map((d) => [d._id, structuredClone(d)]))
const affLabels = new Map()

for (const d of [...posts, ...pages]) {
  const docKey = docIdFor(d)
  const hull = out.get(docKey)
  const path = hull.legacy.originalPath
  const title = hull.title
  report.docs[docKey] ??= { notes: [] }
  Object.assign(report.docs[docKey], { path, wpId: d.id, title })

  const resolveLink = makeResolveLink(docKey)
  const body = htmlToPortableText(d.content.rendered, {
    parse,
    keyPrefix: `w${d.id}x`,
    resolveLink: (href, text) => {
      const r = resolveLink(href)
      if (r.kind === 'affiliate' && text && !affLabels.has(r.ref)) affLabels.set(r.ref, text.replace(/\s*➔\s*$/u, '').replace(/^👉\s*/u, '').trim())
      return r
    },
    resolveImage: (img, caption) => {
      const m = (img.getAttribute('class') ?? '').match(/wp-image-(\d+)/)
      if (!m) { log(docKey, 'warn', `Bild ohne Media-ID verworfen: ${img.getAttribute('src')}`); return null }
      return figureFor(Number(m[1]), { alt: img.getAttribute('alt'), caption, docKey, docTitle: title })
    },
    report: (level, msg) => log(docKey, level, msg),
  })

  const y = d.yoast_head_json ?? {}
  const seo = {
    _type: 'seo',
    metaTitle: cleanTitle(y.title) || hull.seo?.metaTitle,
    ...(y.description ? { metaDescription: decode(y.description) } : {}),
    noindex: C.NOINDEX_PATHS.has(path),
  }
  const canonicalPath = y.canonical ? new URL(y.canonical).pathname : null
  if (canonicalPath && canonicalPath !== path && !(path === '/' && canonicalPath === '/')) seo.canonical = canonicalPath
  if (!seo.metaDescription) log(docKey, 'todo', 'Meta-Description fehlt (auch in WordPress)')

  const mainImage = d.featured_media ? figureFor(d.featured_media, { docKey, docTitle: title }) : undefined
  const legacy = { ...hull.legacy, migratedAt: now }
  const common = { ...hull, title, body, seo, legacy, ...(mainImage ? { mainImage } : {}) }

  if (d.type === 'post') {
    const categories = (d.categories ?? []).filter((c) => C.CATEGORY_MAP[c]).map((c) => ({ _type: 'reference', _key: `cat${c}`, _ref: C.CATEGORY_MAP[c] }))
    const dropped = (d.categories ?? []).filter((c) => !C.CATEGORY_MAP[c])
    if (dropped.length) log(docKey, 'info', `Kategorien außerhalb der Whitelist ignoriert: ${dropped.join(', ')}`)
    out.set(docKey, {
      ...common,
      excerpt: decode(d.excerpt?.rendered).slice(0, 400) || undefined,
      publishedAt: new Date(`${d.date_gmt}Z`).toISOString(),
      updatedAt: new Date(`${d.modified_gmt}Z`).toISOString(),
      categories,
    })
  } else {
    out.set(docKey, common)
  }
  report.docs[docKey].blocks = body.length
  report.docs[docKey].types = body.reduce((a, b) => ((a[b._type] = (a[b._type] ?? 0) + 1), a), {})
}

// Kategorien: Name, Beschreibung, SEO aus WordPress
for (const c of cats) {
  const id = C.CATEGORY_MAP[c.id]
  const doc = out.get(id)
  expect(doc && doc.slug.current === c.slug, `Kategorie ${c.id} passt nicht zur Whitelist (${c.slug})`)
  const desc = decode(c.description)
  out.set(id, {
    ...doc,
    title: decode(c.name),
    ...(desc ? { description: desc } : {}),
    seo: { _type: 'seo', metaTitle: `${decode(c.name)} – Südostasien für Einsteiger`, noindex: false },
  })
  report.docs[id] = { path: `/category/${c.slug}/`, notes: [{ level: 'todo', message: 'Kategorie-Titel war in WordPress kaputt („Begriffstitel“) – neuer SEO-Titel gesetzt, Meta-Description ergänzen' }] }
}

// Affiliate-Links: vollständigen Button-Text aus dem Inhalt übernehmen (CSV war auf 60 Zeichen gekürzt)
for (const [id, label] of affLabels) if (label) out.get(id).label = label

// Einstellungen: Standard-Social-Media-Bild
const og = assets.get(C.DEFAULT_OG_MEDIA_ID)
if (og) {
  out.get('siteSettings').defaultOgImage = { _type: 'image', _sanityAsset: `image@${pathToFileURL(og.file).href}` }
}

// ---------------------------------------------------------------------------
// 7. Schreiben + prüfen
const docs = [...out.values()].map((d) => JSON.parse(JSON.stringify(d)))
writeFileSync(join(OUT_DIR, 'relaunch-import.ndjson'), docs.map((d) => JSON.stringify(d)).join('\n') + '\n')

const verify = await verifyPackage({ ndjsonPath: join(OUT_DIR, 'relaunch-import.ndjson'), root: ROOT })
report.verify = verify
report.finishedAt = new Date().toISOString()
writeFileSync(join(OUT_DIR, 'bericht.json'), JSON.stringify(report, null, 2))
writeFileSync(join(OUT_DIR, 'bericht.md'), renderReport(report, docs))

console.log(`\n${docs.length} Dokumente, ${assets.size} Bilder, ${report.rejectedImages.length} verworfen.`)
console.log(verify.ok ? '✓ Prüfung bestanden.' : `✗ Prüfung mit ${verify.errors.length} Fehler(n) – siehe seed/import/bericht.md`)
process.exitCode = verify.ok ? 0 : 1

function renderReport(r, docs) {
  const count = docs.reduce((a, d) => ((a[d._type] = (a[d._type] ?? 0) + 1), a), {})
  const lines = [
    '# Export-Bericht WordPress → Sanity', '',
    `Lauf: ${r.startedAt} · Dokumente: ${Object.entries(count).map(([k, v]) => `${k} ${v}`).join(', ')}`,
    `Bilder übernommen: ${Object.keys(r.images).length} · verworfen: ${r.rejectedImages.length}`,
    `Prüfung: ${r.verify.ok ? 'bestanden' : `FEHLER (${r.verify.errors.length})`}`, '',
  ]
  if (r.verify.errors.length) lines.push('## Fehler der Prüfung', '', ...r.verify.errors.map((e) => `- ${e}`), '')
  if (r.verify.warnings.length) lines.push('## Hinweise der Prüfung', '', ...r.verify.warnings.map((e) => `- ${e}`), '')
  if (r.global.length) lines.push('## Allgemein', '', ...r.global.map((n) => `- [${n.level}] ${n.message}`), '')
  lines.push('## Bilder', '', '| Media-ID | Quelle | Original | Neu (WebP) | KB vorher → nachher |', '|---|---|---|---|---|')
  for (const i of Object.values(r.images)) lines.push(`| ${i.mediaId} | ${i.source.split('/uploads/')[1]} | ${i.inFormat} ${i.in} | ${i.out} | ${Math.round(i.bytesIn / 1024)} → ${Math.round(i.bytesOut / 1024)} |`)
  if (r.rejectedImages.length) lines.push('', '### Verworfen', '', ...r.rejectedImages.map((i) => `- ${i.mediaId} ${i.source ?? ''}: ${i.reasons.join('; ')}`))
  lines.push('', '## Inhalte', '')
  for (const [id, d] of Object.entries(r.docs)) {
    lines.push(`### ${d.path ?? id} (${id})`, '')
    if (d.blocks != null) lines.push(`Blöcke: ${d.blocks} (${Object.entries(d.types ?? {}).map(([k, v]) => `${k} ${v}`).join(', ')})`, '')
    for (const n of d.notes) lines.push(`- [${n.level}] ${n.message}`)
    lines.push('')
  }
  return lines.join('\n')
}
