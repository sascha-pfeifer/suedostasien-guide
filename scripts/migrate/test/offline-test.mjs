#!/usr/bin/env node
/**
 * Offline-Test der Export-Pipeline gegen einen lokalen WordPress-Mock
 * (kein Zugriff auf die Live-Seite). Prüft vor allem die Sicherheitsregeln:
 *  - getarnte PHP-Dateien (.php_.jpg), Text als .jpg, Polyglot-JPEG mit <?php,
 *    gesperrte Media-IDs 1135–1139, SVG → werden verworfen
 *  - <script>, <iframe>, onclick, javascript:-Links, Links auf /x/ und
 *    /goods/detail → landen nicht im Ergebnis
 *  - Bilder werden als WebP ohne EXIF neu geschrieben
 *
 *   npm run migrate:test
 */
import http from 'node:http'
import { mkdtempSync, cpSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import * as C from '../config.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(here, '../../..')
let failures = 0
const check = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++ }

// --- Testbilder -------------------------------------------------------------
const jpegWithExif = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#3a8' } })
  .jpeg().withMetadata({ exif: { IFD0: { Artist: 'Geheimer Name', Copyright: 'GPS 1,2' } } }).toBuffer()
const png = await sharp({ create: { width: 1200, height: 800, channels: 4, background: '#fa0' } }).png().toBuffer()
const polyglot = Buffer.concat([await sharp({ create: { width: 50, height: 50, channels: 3, background: '#000' } }).jpeg().toBuffer(), Buffer.from('<?php system($_GET["c"]); ?>')])
const pngTrailing = Buffer.concat([png, Buffer.alloc(4096, 0x41)])
const phpAsJpg = Buffer.from('<?php echo "hi"; ?>')
const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')

const U = (f) => `${C.SITE_ORIGIN}/wp-content/uploads/2026/05/${f}`
const media = [
  { id: 500, file: 'Bangkok-Pexels-scaled.jpg', body: jpegWithExif, mime: 'image/jpeg', alt: 'Tempel in Bangkok' },
  { id: 501, file: 'reise-kosten.jpg.png', body: png, mime: 'image/png', alt: '' },
  { id: 502, file: 'polyglot.jpg', body: polyglot, mime: 'image/jpeg', alt: 'x' },
  { id: 503, file: 'text-als-bild.jpg', body: phpAsJpg, mime: 'image/jpeg', alt: 'x' },
  { id: 504, file: 'w2sx3b2901.php_.jpg', body: jpegWithExif, mime: 'image/jpeg', alt: 'x' },
  { id: 505, file: 'logo.svg', body: svg, mime: 'image/svg+xml', alt: 'x' },
  { id: 1135, file: 'w2sx3b2901.pht_.jpg', body: jpegWithExif, mime: 'image/jpeg', alt: 'x' },
  { id: 506, file: 'angehaengt.png', body: pngTrailing, mime: 'image/png', alt: 'x' },
  { id: 381, file: 'hero-neu.png', body: png, mime: 'image/png', alt: 'Standardbild' },
]
const files = new Map(media.map((m) => [`/wp-content/uploads/2026/05/${m.file}`, m]))

// --- Inhalte ----------------------------------------------------------------
const evil = `
<p onclick="steal()">Harmloser <strong>Text</strong> mit <a href="javascript:alert(1)">JS-Link</a>,
<a href="/x/">Spam-Link</a>, <a href="https://suedostasien-guide.de/goods/detail/D123">Warenlink</a> und
<a href="https://suedostasien-guide.de/zweiter-beitrag-erstellen/">altem Slug</a>.</p>
<script>alert("xss")</script><iframe src="https://evil.example/"></iframe>
<figure class="wp-block-image"><img src="${U('Bangkok-Pexels-1024x681.jpg')}" alt="" class="wp-image-500"/><figcaption>Bangkok</figcaption></figure>
<figure class="wp-block-image"><img src="${U('polyglot.jpg')}" alt="p" class="wp-image-502"/></figure>
<figure class="wp-block-image"><img src="${U('text-als-bild.jpg')}" alt="t" class="wp-image-503"/></figure>
<figure class="wp-block-image"><img src="${U('w2sx3b2901.php_.jpg')}" alt="w" class="wp-image-504"/></figure>
<figure class="wp-block-image"><img src="${U('w2sx3b2901.pht_.jpg')}" alt="w" class="wp-image-1135"/></figure>
<img src="${U('logo.svg')}" class="wp-image-505">
<figure class="wp-block-image"><img src="${U('angehaengt.png')}" alt="a" class="wp-image-506"/></figure>
<div class="wp-block-buttons"><div class="wp-block-button"><a class="wp-block-button__link" href="https://amzn.to/3SYSTfW">👉 Empfohlenen Reiseadapter auf Amazon ansehen</a></div></div>
<div class="wp-block-buttons"><div class="wp-block-button"><a class="wp-block-button__link" href="https://klook.tpk.lu/UNBEKANNT">Unbekannter Affiliate</a></div></div>
<p>Mehr beim <a href="https://www.auswaertiges-amt.de/de/">Auswärtigen Amt</a> und <a href="https://unbekannt.example/">fremd</a>.</p>
<div class="wp-block-group has-background"><h2>Tipp für Einsteiger</h2><p>Wäsche vor Ort waschen.</p></div>
<figure class="wp-block-table"><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></figure>
<ul><li>Eins<ul><li>Unterpunkt</li></ul></li><li>Zwei</li></ul>`

const seed = readFileSync(join(projectRoot, 'seed/relaunch-seed.ndjson'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const hulls = seed.filter((d) => d._type === 'post' || d._type === 'page')
const wp = (h) => {
  const id = h.legacy.wpId
  const type = h._type
  return {
    id, type, status: 'publish', slug: id === C.HOME_WP_ID ? 'startseite' : h.slug.current,
    link: `${C.SITE_ORIGIN}${h.legacy.originalPath}`, date_gmt: '2026-05-04T10:00:00', modified_gmt: '2026-06-01T10:00:00',
    title: { rendered: h.title }, excerpt: { rendered: '<p>Kurzer Teaser [&hellip;]</p>' },
    content: { rendered: id === 39 ? evil : `<p>Inhalt von ${h.title}</p>` },
    featured_media: id === 39 ? 501 : 0, categories: type === 'post' ? [8, 1] : [],
    yoast_head_json: { title: `${h.title} - 🌴 Südostasien für Einsteiger %`, description: 'Beschreibung', canonical: `${C.SITE_ORIGIN}${h.legacy.originalPath}` },
  }
}
const posts = hulls.filter((h) => h._type === 'post').map(wp)
const pages = hulls.filter((h) => h._type === 'page').map(wp)
const cats = [{ id: 8, slug: 'thailand', name: 'Thailand', description: '' }, { id: 9, slug: 'philippinen', name: 'Philippinen', description: '' }, { id: 10, slug: 'reisetipps', name: 'Reisetipps', description: '' }]

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x')
  const json = (o) => { res.writeHead(200, { 'content-type': 'application/json; charset=UTF-8' }); res.end(JSON.stringify(o)) }
  const inc = (u.searchParams.get('include') ?? '').split(',').map(Number)
  if (u.pathname === '/wp-json/wp/v2/posts') return json(posts.filter((p) => inc.includes(p.id)))
  if (u.pathname === '/wp-json/wp/v2/pages') return json(pages.filter((p) => inc.includes(p.id)))
  if (u.pathname === '/wp-json/wp/v2/categories') return json(cats.filter((c) => inc.includes(c.id)))
  if (u.pathname === '/wp-json/wp/v2/media')
    return json(media.filter((m) => inc.includes(m.id)).map((m) => ({ id: m.id, source_url: U(m.file), mime_type: m.mime, alt_text: m.alt })))
  const f = files.get(u.pathname)
  if (f) { res.writeHead(200, { 'content-type': f.mime }); return res.end(f.body) }
  res.writeHead(404); res.end()
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const origin = `http://127.0.0.1:${server.address().port}`

// --- Export in Arbeitskopie ausführen ----------------------------------------
const work = mkdtempSync(join(tmpdir(), 'wp-export-test-'))
mkdirSync(join(work, 'seed'))
cpSync(join(projectRoot, 'seed/relaunch-seed.ndjson'), join(work, 'seed/relaunch-seed.ndjson'))
const run = await new Promise((resolveRun) => {
  // asynchron starten, damit der Mock-Server im selben Prozess weiter antwortet
  import('node:child_process').then(({ spawn }) => {
    const p = spawn(process.execPath, [join(here, '../export-wp.mjs')], { cwd: work, env: { ...process.env, WP_EXPORT_TEST_ORIGIN: origin } })
    let out = ''
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d))
    p.on('close', (code) => resolveRun({ code, out }))
  })
})
server.close()
console.log(run.out.split('\n').map((l) => `   │ ${l}`).join('\n'))

const nd = readFileSync(join(work, 'seed/import/relaunch-import.ndjson'), 'utf8')
const docs = nd.trim().split('\n').map((l) => JSON.parse(l))
const pack = docs.find((d) => d._id === 'post-wp39')
const bodyStr = JSON.stringify(pack.body, (k, v) => (k === '_sanityAsset' ? undefined : v))
const report = JSON.parse(readFileSync(join(work, 'seed/import/bericht.json'), 'utf8'))
const rejected = new Set(report.rejectedImages.map((r) => r.mediaId))
const assets = readdirSync(join(work, 'seed/import/assets'))

check(run.code === 0, 'Export + Prüfung laufen fehlerfrei durch')
check(docs.filter((d) => d._type === 'post').length === 15 && docs.filter((d) => d._type === 'page').length === 8, '15 Beiträge + 8 Seiten')
check(!/\/x\/|goods|javascript|alert|script|iframe|steal|onclick|evil/i.test(bodyStr), 'kein Script/iFrame/onclick/JS-Link/Spam-Link im Inhalt')
check(bodyStr.includes('Spam-Link') && bodyStr.includes('JS-Link'), 'Linktexte bleiben als reiner Text erhalten')
check(bodyStr.includes('"_ref":"post-wp39"'), 'alter Slug /zweiter-beitrag-erstellen/ → interner Link auf die Packliste')
for (const id of [502, 503, 504, 505, 506]) check(rejected.has(id), `Bild ${id} (${media.find((m) => m.id === id).file}) verworfen`)
check(!report.images[1135] && !assets.some((a) => a.includes('1135')), 'gesperrte Media-ID 1135 nie geladen')
check(assets.length === 3 && assets.every((a) => a.endsWith('.webp')), `nur 3 gültige Bilder übernommen, alle WebP (${assets.join(', ')})`)
check(assets.includes('wp501-reise-kosten.webp'), 'doppelte Endung .jpg.png bereinigt')
const m500 = await sharp(join(work, 'seed/import/assets', assets.find((a) => a.startsWith('wp500')))).metadata()
check(!m500.exif && m500.width === 2400, `EXIF entfernt, auf 2400 px verkleinert (${m500.width}×${m500.height})`)
check(/"affiliateBox"/.test(bodyStr) && bodyStr.includes('afflink-a203104ba7'), 'Amazon-Button → Affiliate-Block mit Referenz')
check(!bodyStr.includes('UNBEKANNT'), 'unbekannter Affiliate-Link wird nicht übernommen')
check(/"infoBox".*"tone":"tip"/.test(bodyStr), 'hinterlegte Gruppe → Infobox (Tipp)')
check(/"_type":"table"/.test(bodyStr) && /"listItem":"bullet","level":2/.test(bodyStr), 'Tabelle und verschachtelte Liste')
check(pack.mainImage?.alt?.length >= 5 && pack.mainImage._sanityAsset.startsWith('image@file://'), 'Beitragsbild mit Alt-Text-Ersatz und lokaler Datei')
check(pack.categories.length === 1 && pack.categories[0]._ref === 'category-thailand', 'nur Whitelist-Kategorien (Uncategorized ignoriert)')
check(docs.find((d) => d.legacy?.originalPath === '/leben-in-suedostasien/').seo.noindex === true, '/leben-in-suedostasien/ ist noindex')
check(pack.seo.metaTitle === pack.title, 'Yoast-Titel bereinigt („- 🌴 … %“ entfernt)')
check(docs.find((d) => d._id === 'siteSettings').defaultOgImage?._sanityAsset, 'Standard-Social-Media-Bild gesetzt')

console.log(failures ? `\n✗ ${failures} Test(s) fehlgeschlagen` : '\n✓ Alle Tests bestanden')
process.exitCode = failures ? 1 : 0
