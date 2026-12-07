#!/usr/bin/env node
/**
 * Prüft das Import-Paket seed/import/relaunch-import.ndjson, BEVOR es nach
 * Sanity geht:
 *  - nur erlaubte Dokument-/Block-Typen, Styles und Marks (wie blockContent)
 *  - alle Referenzen zeigen auf Dokumente im Paket
 *  - genau die Whitelist: 15 Beiträge, 8 Seiten, 3 Rechtsseiten, 3 Kategorien;
 *    /x/ und /maler-test-onepager/ fehlen; /leben-in-suedostasien/ ist noindex
 *  - flache Slugs eindeutig
 *  - keine verbotenen Muster (goods/detail, .php, base64, eval(, <script, …)
 *  - jede _sanityAsset-Datei existiert, ist echtes WebP und liegt in seed/import/assets
 *  - Alt-Texte vorhanden, Affiliate-Links nur über affiliateLink-Referenzen
 *
 *   node scripts/migrate/verify.mjs [pfad/zur/datei.ndjson]
 */
import { readFileSync, existsSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as C from './config.mjs'

const ALLOWED_DOC_TYPES = new Set(['post', 'page', 'legalPage', 'category', 'affiliatePartner', 'affiliateLink', 'siteSettings'])
const BODY_TYPES = new Set(['block', 'figure', 'infoBox', 'faq', 'affiliateBox', 'table'])
const STYLES = new Set(['normal', 'h2', 'h3', 'h4', 'blockquote'])
const DECORATORS = new Set(['strong', 'em'])
const ANNOTATIONS = new Set(['externalLink', 'internalLink', 'affiliateLinkMark'])

export async function verifyPackage({ ndjsonPath, root = process.cwd() }) {
  const errors = []
  const warnings = []
  const err = (m) => errors.push(m)
  const lines = readFileSync(ndjsonPath, 'utf8').split('\n').filter(Boolean)
  const docs = lines.map((l, i) => {
    try { return JSON.parse(l) } catch { err(`Zeile ${i + 1}: kein gültiges JSON`); return null }
  }).filter(Boolean)
  const ids = new Set()
  for (const d of docs) {
    if (ids.has(d._id)) err(`doppelte _id ${d._id}`)
    ids.add(d._id)
    if (!ALLOWED_DOC_TYPES.has(d._type)) err(`${d._id}: unerlaubter Typ ${d._type}`)
    if (d._id.startsWith('drafts.')) err(`${d._id}: Entwurf im Import`)
  }

  // Whitelist-Abgleich
  const count = (t) => docs.filter((d) => d._type === t).length
  const expectN = (t, n) => { if (count(t) !== n) err(`erwartet ${n}× ${t}, gefunden ${count(t)}`) }
  expectN('post', C.POST_IDS.length)
  expectN('page', C.PAGE_IDS.length)
  expectN('legalPage', 3)
  expectN('category', 3)
  const wpIds = new Set(docs.map((d) => d.legacy?.wpId).filter(Boolean))
  for (const id of [...C.POST_IDS, ...C.PAGE_IDS]) if (!wpIds.has(id)) err(`WP-ID ${id} fehlt im Paket`)
  for (const id of [1126, 1214]) if (wpIds.has(id)) err(`WP-ID ${id} (ausgeschlossen) ist im Paket`)

  const flat = new Map()
  for (const d of docs.filter((d) => ['post', 'page', 'legalPage'].includes(d._type))) {
    const s = d.slug?.current
    if (!s || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) err(`${d._id}: ungültiger Slug „${s}“`)
    if (flat.has(s)) err(`Slug „${s}“ doppelt (${flat.get(s)}, ${d._id})`)
    flat.set(s, d._id)
    if (['x', 'maler-test-onepager'].includes(s)) err(`${d._id}: ausgeschlossener Slug ${s}`)
    const p = d.legacy?.originalPath
    if (p && C.NOINDEX_PATHS.has(p) && d.seo?.noindex !== true) err(`${p} muss noindex sein`)
    if (p && !C.NOINDEX_PATHS.has(p) && d.seo?.noindex === true) err(`${p} ist unerwartet noindex`)
  }

  // Verbotene Muster – Felder, die Quell-URLs/-Pfade dokumentieren, ausgenommen
  for (const d of docs) {
    const scan = JSON.stringify(d, (k, v) => (['legacyUrl', 'url', 'legacy', '_sanityAsset', 'notes', 'deeplinkTemplate', 'dashboardUrl', 'usedOn'].includes(k) ? undefined : v))
    for (const re of C.FORBIDDEN_CONTENT_PATTERNS) if (re.test(scan)) err(`${d._id}: verbotenes Muster ${re}`)
    if (/<\/?[a-z][a-z0-9]*[\s>]/i.test(scan.replace(/\\n/g, ' '))) warnings.push(`${d._id}: Text enthält etwas, das wie ein HTML-Tag aussieht – bitte ansehen`)
  }

  // Referenzen + Assets + Body-Struktur
  const assetFiles = new Set()
  const assetRoot = resolve(root, 'seed/import/assets') + sep
  function walk(v, path, docId) {
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${path}[${i}]`, docId))
    if (!v || typeof v !== 'object') return
    if (v._type === 'reference' && !ids.has(v._ref)) err(`${docId} ${path}: Referenz auf fehlendes Dokument ${v._ref}`)
    if (v._sanityAsset) {
      const m = /^image@(file:\/\/.+)$/.exec(v._sanityAsset)
      if (!m) err(`${docId} ${path}: _sanityAsset ist keine lokale Bilddatei`)
      else {
        const f = fileURLToPath(m[1])
        if (!resolve(f).startsWith(assetRoot)) err(`${docId} ${path}: Asset außerhalb von seed/import/assets`)
        else if (!existsSync(f)) err(`${docId} ${path}: Datei fehlt ${f}`)
        else {
          const b = readFileSync(f)
          if (!(b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP')) err(`${docId}: ${f} ist kein WebP`)
          if (statSync(f).size > 5 * 1024 * 1024) warnings.push(`${docId}: ${f} größer als 5 MB`)
          assetFiles.add(f)
        }
      }
      if (v._type === 'figure' && (!v.alt || v.alt.trim().length < 5)) err(`${docId} ${path}: Alt-Text fehlt`)
    }
    for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`, docId)
  }
  function checkBlocks(arr, docId, field, { styles = STYLES, types = BODY_TYPES } = {}) {
    if (!Array.isArray(arr)) return
    const keys = new Set()
    for (const b of arr) {
      if (!b._key) err(`${docId}.${field}: Block ohne _key`)
      if (keys.has(b._key)) err(`${docId}.${field}: doppelter _key ${b._key}`)
      keys.add(b._key)
      if (!types.has(b._type)) err(`${docId}.${field}: unerlaubter Blocktyp ${b._type}`)
      if (b._type === 'block') {
        if (!styles.has(b.style)) err(`${docId}.${field}: unerlaubter Style ${b.style}`)
        if (b.listItem && !['bullet', 'number'].includes(b.listItem)) err(`${docId}.${field}: Listentyp ${b.listItem}`)
        const defs = new Map((b.markDefs ?? []).map((m) => [m._key, m]))
        for (const m of defs.values()) {
          if (!ANNOTATIONS.has(m._type)) err(`${docId}.${field}: unerlaubte Annotation ${m._type}`)
          if (m._type === 'externalLink') {
            if (!/^(https?:\/\/|mailto:)/.test(m.href ?? '')) err(`${docId}: externer Link ohne gültiges Ziel ${m.href}`)
            if (C.AFFILIATE_HOST_PATTERNS.some((p) => { try { return p.test(new URL(m.href).hostname) } catch { return false } }))
              err(`${docId}: Affiliate-URL als normaler Link ${m.href}`)
          }
        }
        for (const c of b.children ?? []) {
          if (c._type !== 'span') err(`${docId}.${field}: Inline-Typ ${c._type}`)
          for (const mk of c.marks ?? []) if (!DECORATORS.has(mk) && !defs.has(mk)) err(`${docId}.${field}: Mark ${mk} ohne Definition`)
        }
      }
      if (b._type === 'infoBox') checkBlocks(b.body, docId, `${field}.infoBox`, { styles: new Set(['normal']), types: new Set(['block']) })
      if (b._type === 'affiliateBox' && !(b.links?.length)) err(`${docId}: leerer Affiliate-Block`)
    }
  }
  for (const d of docs) {
    walk(d, '', d._id)
    checkBlocks(d.body, d._id, 'body')
  }

  // Inhalte vorhanden?
  for (const d of docs.filter((d) => d._type === 'post' || d._type === 'page')) {
    if (!d.body?.length) warnings.push(`${d._id} (${d.legacy?.originalPath}): kein Inhalt`)
    if (d._type === 'post' && !d.categories?.length) warnings.push(`${d._id}: keine Kategorie`)
  }
  // Affiliate-Links: Status
  for (const l of docs.filter((d) => d._type === 'affiliateLink' && d.status !== 'active'))
    warnings.push(`Affiliate-Link „${l.label}“: Status ${l.status} – ${l.notes ?? ''}`)
  // Platzhalter
  const ph = docs.filter((d) => /PLATZHALTER/.test(JSON.stringify(d))).map((d) => d._id)
  if (ph.length) warnings.push(`Platzhalter noch offen in: ${ph.join(', ')}`)

  return { ok: errors.length === 0, errors, warnings, documents: docs.length, assets: assetFiles.size }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const p = resolve(process.argv[2] ?? 'seed/import/relaunch-import.ndjson')
  const r = await verifyPackage({ ndjsonPath: p })
  for (const e of r.errors) console.error(`✗ ${e}`)
  for (const w of r.warnings) console.warn(`! ${w}`)
  console.log(`${r.documents} Dokumente, ${r.assets} Bilddateien – ${r.ok ? '✓ bestanden' : `✗ ${r.errors.length} Fehler`}`)
  process.exitCode = r.ok ? 0 : 1
}
