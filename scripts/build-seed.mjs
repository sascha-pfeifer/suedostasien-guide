#!/usr/bin/env node
/**
 * Erzeugt seed/relaunch-seed.ndjson aus den Whitelist-CSVs.
 *
 *   node scripts/build-seed.mjs <ordner-mit-whitelist-csvs>
 *   npx sanity dataset import seed/relaunch-seed.ndjson production --missing
 *
 * Enthält: Affiliate-Partner, Affiliate-Links, Kategorien, Einstellungen,
 * Rechtsseiten (mit PLATZHALTERN) sowie leere Hüllen für die Whitelist-
 * Beiträge/-Seiten (Titel, Slug, WP-ID, SEO-Titel). Die eigentlichen Texte
 * kommen später aus dem bereinigten WordPress-Import.
 * --missing sorgt dafür, dass bereits vorhandene Dokumente nie überschrieben werden.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'

const dir = process.argv[2]
if (!dir) {
  console.error('Aufruf: node scripts/build-seed.mjs <ordner-mit-whitelist-csvs>')
  process.exit(1)
}

function parseCsv(file) {
  const text = readFileSync(join(dir, file), 'utf8').replace(/^﻿/, '')
  const rows = []
  let row = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ';') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); cell = ''
      if (row.some((x) => x !== '')) rows.push(row)
      row = []
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const [head, ...body] = rows
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])))
}

const id = (prefix, s) => `${prefix}-${createHash('sha1').update(s).digest('hex').slice(0, 10)}`
const key = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12)
const ref = (_ref) => ({ _type: 'reference', _ref })
const now = new Date().toISOString()
const cleanTitle = (t) => t.replace(/\s*-\s*🌴.*$/u, '').trim()

const docs = []

// --- Affiliate-Partner -------------------------------------------------------
// Bestätigt von Sascha am 06.12.2026:
//  - Travelpayouts-Marker 755468 (gilt für Klook, Kiwi.com, Aviasales, Yesim)
//  - Klook läuft über Travelpayouts, keine eigene Klook-ID
//  - Amazon-Tracking-ID suedostasie0a-21
const TP_MARKER = '755468'
const AMAZON_TAG = 'suedostasie0a-21'
const TP_NOTE = 'Travelpayouts-Programm, Marker 755468 (bestätigt 06.12.2026). Bestehende *.tpk.lu-Kurzlinks enthalten den Marker bereits.'
const PARTNERS = {
  klook: {
    name: 'Klook', network: 'travelpayouts', partnerId: TP_MARKER,
    // Vorlage bewusst leer: Die exakten tp.media-Parameter (Projekt-ID „trs“, Programm „p“,
    // campaign_id) stehen nur im Travelpayouts-Dashboard. Solange sie fehlt, gibt das Frontend
    // die Klook-URL mit rel="sponsored" aus, aber ohne Provision → Status „Prüfen“.
    deeplinkTemplate: 'PLATZHALTER_TRAVELPAYOUTS_DEEPLINK_VORLAGE (Travelpayouts > Tools > Links: einen Klook-Link erzeugen, aufklappen, Marker durch {partnerId} und Ziel-URL durch {url} ersetzen)',
    dashboardUrl: 'https://app.travelpayouts.com/',
    notes: `${TP_NOTE} Keine eigene Klook-ID. Der Fähren-Link aus /transport-suedostasien-einsteiger/ nutzt den geprüften Kurzlink klook.tpk.lu/SEjpeYV2 (landet am 06.12.2026 auf derselben Klook-Fährenseite, aff_pid=755468). Zug- und Flughafen-Transfer-Link: Partnerlink in Travelpayouts erzeugen und als URL eintragen, dann Status „Aktiv“.`,
  },
  kiwi: { name: 'Kiwi.com', network: 'travelpayouts', partnerId: TP_MARKER, notes: TP_NOTE },
  aviasales: { name: 'Aviasales', network: 'travelpayouts', partnerId: TP_MARKER, notes: TP_NOTE },
  yesim: { name: 'Yesim', network: 'travelpayouts', partnerId: TP_MARKER, notes: TP_NOTE },
  safetywing: { name: 'SafetyWing', network: 'referral', partnerId: '26589431', notes: 'referenceID aus den bestehenden Links übernommen.' },
  amazon: {
    name: 'Amazon', network: 'amazon', partnerId: AMAZON_TAG, isAmazon: true,
    notes: 'Tracking-ID suedostasie0a-21 (bestätigt 06.12.2026). Die amzn.to-Kurzlinks wurden in deinem PartnerNet-Konto erzeugt und enthalten die ID bereits. Neue Links: im PartnerNet (SiteStripe) erzeugen oder ?tag=suedostasie0a-21 anhängen.',
  },
}

/**
 * Die 3 Klook-Links ohne Partner-ID (alle aus /transport-suedostasien-einsteiger/)
 * werden über Travelpayouts abgebildet.
 */
const KLOOK_TP_MAPPING = {
  'https://www.klook.com/de/transport/?target_slug=%2Fde%2Ftransport%2Fttd%2Fferries%2F': {
    url: 'https://klook.tpk.lu/SEjpeYV2', status: 'active', useDeeplinkTemplate: false,
    notes: 'Über Travelpayouts abgebildet: geprüfter Kurzlink mit Marker 755468, Ziel identisch (Klook Fähren). Alte direkte Klook-URL ohne Partner-ID siehe „Ursprüngliche URL“.',
  },
  'https://www.klook.com/de/transport/?target_slug=%2Fde%2Ftransport%2Fttd%2Ftrains%2F': {
    status: 'review', useDeeplinkTemplate: true,
    notes: 'Über Travelpayouts abbilden: In Travelpayouts > Tools > Links diese Klook-URL einfügen, erzeugten klook.tpk.lu-Link hier als Ziel-URL eintragen, „Über Deeplink-Vorlage“ ausschalten, Status „Aktiv“.',
  },
  'https://www.klook.com/de/airport-transfers/': {
    status: 'review', useDeeplinkTemplate: true,
    notes: 'Über Travelpayouts abbilden: In Travelpayouts > Tools > Links diese Klook-URL einfügen, erzeugten klook.tpk.lu-Link hier als Ziel-URL eintragen, „Über Deeplink-Vorlage“ ausschalten, Status „Aktiv“.',
  },
}
for (const [k, p] of Object.entries(PARTNERS)) {
  docs.push({ _id: `partner-${k}`, _type: 'affiliatePartner', isAmazon: false, ...p })
}
const partnerKey = (anbieter) => {
  const a = anbieter.toLowerCase()
  if (a.includes('amazon')) return 'amazon'
  if (a.includes('safetywing')) return 'safetywing'
  if (a.includes('klook')) return 'klook'
  if (a.includes('kiwi')) return 'kiwi'
  if (a.includes('aviasales')) return 'aviasales'
  if (a.includes('yesim')) return 'yesim'
  throw new Error(`Unbekannter Anbieter: ${anbieter}`)
}

// --- Affiliate-Links (dedupliziert nach URL) -----------------------------------
const links = new Map()
for (const r of parseCsv('whitelist-affiliate.csv')) {
  const url = r['Ziel-URL']
  const pk = partnerKey(r['Anbieter / Netzwerk'])
  const missing = /ohne Partner-ID/i.test(r['Anbieter / Netzwerk']) || /keine Partner-ID/i.test(r['Anmerkung'] ?? '')
  const existing = links.get(url)
  if (existing) { existing.usedOn = [...new Set([...existing.usedOn, r['Quellseite']])]; continue }
  const tp = KLOOK_TP_MAPPING[url]
  links.set(url, {
    _id: id('afflink', url),
    _type: 'affiliateLink',
    label: r['Linktext'].replace(/\s*➔\s*$/u, '').replace(/^👉\s*/u, '').trim(),
    partner: ref(`partner-${pk}`),
    url: tp?.url ?? url,
    legacyUrl: url,
    useDeeplinkTemplate: tp ? tp.useDeeplinkTemplate : missing,
    status: tp ? tp.status : missing ? 'missingPartnerId' : 'active',
    usedOn: [r['Quellseite']],
    notes: tp?.notes ?? (r['Anmerkung'] || undefined),
  })
}
docs.push(...links.values())

// --- Kategorien, Beiträge, Seiten ---------------------------------------------
const SKIP = new Set(['/x/', '/maler-test-onepager/']) // siehe FLAGGED_PATHS (gone)
const NOINDEX = new Set(['/leben-in-suedostasien/'])
const LEGAL = { '/impressum/': 'impressum', '/privacy-policy/': 'datenschutz', '/cookie-richtlinie-eu/': 'cookies' }
let homeId = null

// --- Rechtsseiten: klar markierte Platzhalter (Sascha pflegt die finalen Texte) ---
const P = (text, style = 'normal', k = text) => ({
  _type: 'block', _key: key(`${style}:${k}`), style, markDefs: [],
  children: [{ _type: 'span', _key: key(`s:${style}:${k}`), marks: [], text }],
})
const PH = (text) => P(`⚠ PLATZHALTER – ${text}`)
function legalBody(t) {
  if (t === 'impressum') return [
    PH('Die Pflichtangaben nach § 5 DDG (Name, Anschrift, Kontakt) werden aus den Feldern oben automatisch ausgegeben. Hier nur ergänzende Angaben eintragen.'),
    P('Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV', 'h2'),
    PH('Name und Anschrift eintragen (oder im Feld „Verantwortlich nach § 18 Abs. 2 MStV“ oben).'),
    P('Haftung für Inhalte und Links', 'h2'),
    PH('Eigenen, geprüften Text einfügen.'),
    P('Hinweis: Der Abschnitt zu Affiliate-Links und zum Amazon-Partnerprogramm wird automatisch angehängt (Einstellung „Affiliate-Abschnitt anhängen“).', 'normal', 'impressum-aff'),
  ]
  if (t === 'datenschutz') return [
    PH('Vollständige Datenschutzerklärung einfügen und rechtlich prüfen lassen. Die alte WordPress-Fassung (e-recht24/Complianz) wurde bewusst NICHT übernommen, weil sich Hosting (Vercel), CMS (Sanity) und Cookies ändern.'),
    P('Verantwortliche Stelle', 'h2'),
    PH('Name, Anschrift, E-Mail.'),
    P('Hosting (Vercel) und Content-Management (Sanity)', 'h2'),
    PH('Angaben zu Vercel Inc. und Sanity AS, Rechtsgrundlage, Drittlandübermittlung.'),
    P('Server-Logfiles', 'h2'),
    PH('Art, Zweck und Speicherdauer.'),
    P('Affiliate-Links (Travelpayouts, Amazon PartnerNet, SafetyWing)', 'h2'),
    PH('Datenverarbeitung beim Klick auf Partnerlinks beschreiben (Cookies/Tracking der Partner). Der Kurzhinweis zu Affiliate-Links und die Amazon-Partnererklärung werden zusätzlich automatisch angehängt.'),
    P('Deine Rechte', 'h2'),
    PH('Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit, Widerspruch, Beschwerde bei der Aufsichtsbehörde.'),
  ]
  return [
    PH('Cookie-Richtlinie einfügen, sobald feststeht, welche Cookies bzw. Dienste die neue Seite einsetzt. Die alte Complianz-Fassung wurde bewusst NICHT übernommen.'),
    P('Eingesetzte Cookies und Dienste', 'h2'),
    PH('Liste der Cookies/Dienste mit Zweck, Anbieter und Speicherdauer.'),
    P('Einwilligung verwalten', 'h2'),
    PH('Hinweis, wie Besucher ihre Einwilligung ändern oder widerrufen (nur nötig, falls ein Consent-Tool eingesetzt wird).'),
  ]
}

for (const r of parseCsv('whitelist-urls.csv')) {
  const path = r['Pfad']
  if (SKIP.has(path)) continue
  const wpId = r['WP-ID'] ? Number(r['WP-ID']) : undefined
  const legacy = { _type: 'legacyInfo', wpId, originalPath: path, migratedAt: now }
  const title = cleanTitle(r['H1'] || r['Title'])
  const seo = { _type: 'seo', metaTitle: cleanTitle(r['Title']) || undefined, noindex: NOINDEX.has(path) }

  if (r['Typ'] === 'Kategorie') {
    docs.push({ _id: `category-${r['Slug']}`, _type: 'category', title: r['Slug'][0].toUpperCase() + r['Slug'].slice(1), slug: { _type: 'slug', current: r['Slug'] } })
    continue
  }
  if (path === '/blog/') continue // feste Route
  if (LEGAL[path]) {
    const t = LEGAL[path]
    docs.push({
      _id: `legal-${t}`, _type: 'legalPage', legalType: t,
      title: { impressum: 'Impressum', datenschutz: 'Datenschutzerklärung', cookies: 'Cookie-Richtlinie (EU)' }[t],
      slug: { _type: 'slug', current: r['Slug'] },
      includeAffiliateSection: t !== 'cookies',
      ...(t === 'impressum' ? { impressum: {
        name: 'PLATZHALTER: Vor- und Nachname', street: 'PLATZHALTER: Straße Hausnummer', zipCity: 'PLATZHALTER: PLZ Ort',
        country: 'Deutschland', email: 'platzhalter@example.com', phone: 'PLATZHALTER: Telefon',
      } } : {}),
      body: legalBody(t),
      lastReviewed: undefined,
      seo, legacy,
    })
    continue
  }
  const isHome = path === '/'
  const slug = isHome ? 'startseite' : r['Slug']
  const _id = `${r['Typ'] === 'Beitrag' ? 'post' : 'page'}-wp${wpId ?? slug}`
  if (isHome) homeId = _id
  const base = { _id, title, slug: { _type: 'slug', current: slug }, seo, legacy }
  if (r['Typ'] === 'Beitrag') {
    docs.push({ ...base, _type: 'post', publishedAt: r['Veröffentlicht'] ? `${r['Veröffentlicht']}T08:00:00.000Z` : now })
  } else {
    const hub = /Länder-Hub/.test(r['Hinweis'] ?? '')
    docs.push({ ...base, _type: 'page', pageType: hub ? 'hub' : path === '/kontakt/' ? 'contact' : 'standard' })
  }
}

docs.push({
  _id: 'siteSettings', _type: 'siteSettings', siteTitle: 'Südostasien für Einsteiger',
  homePage: homeId ? ref(homeId) : undefined,
  amazonDisclosure: 'Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.',
  affiliateDisclosure: 'Dieser Beitrag enthält Affiliate-Links (mit * gekennzeichnet). Wenn du über einen solchen Link buchst oder kaufst, erhalte ich eine kleine Provision. Für dich ändert sich am Preis nichts.',
})

mkdirSync('seed', { recursive: true })
const out = docs.map((d) => JSON.stringify(d, (k, v) => (v === undefined ? undefined : v))).join('\n') + '\n'
writeFileSync('seed/relaunch-seed.ndjson', out)
const count = docs.reduce((a, d) => ((a[d._type] = (a[d._type] ?? 0) + 1), a), {})
console.log('seed/relaunch-seed.ndjson geschrieben:', count)
