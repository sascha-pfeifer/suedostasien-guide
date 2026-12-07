# suedostasien-guide.de – Relaunch

Next.js 16.5 (App Router, Turbopack) · Tailwind CSS 4.3 · Sanity 6.27 (Studio eingebettet unter `/studio`) · next-sanity 13.5 · Hosting: Vercel · Node ≥ 22.12

Grundlage: `inventar/whitelist-relaunch.md`, `whitelist-urls.csv`, `whitelist-affiliate.csv`, `whitelist-redirects.csv` (Stand 04.12.2026).

## Schnellstart

```bash
cp .env.example .env.local        # Projekt-ID usw. eintragen
npm install
npm run dev                       # http://localhost:3000, Studio: http://localhost:3000/studio/
npm run seed:build                # erzeugt seed/relaunch-seed.ndjson aus ../inventar
npx sanity login
npm run migrate:export            # sicherer Export der Whitelist-Inhalte + Bilder → seed/import/ (siehe MIGRATION.md)
npm run migrate:import            # importiert alles inkl. Inhalte und Bilder (--missing: überschreibt nichts)
```

In sanity.io/manage zusätzlich: CORS-Origin `http://localhost:3000` und `https://suedostasien-guide.de` (mit Credentials) und einen Webhook auf `/api/revalidate` (Projection `{_type, "slug": slug.current}`, Secret = `SANITY_REVALIDATE_SECRET`).

## Aufbau

```
src/
  proxy.ts                    Statuscodes: 301-Redirects, 410 für Spam/Nicht-Bestand, Slash am Ende
  config/url-policy.ts        ★ Whitelist, Redirects, die 3 markierten Pfade, Archiv- und Spam-Regeln
  lib/affiliate.ts            ★ rel="sponsored noopener noreferrer", Affiliate-Domains, Deeplink-Bau
  lib/affiliate-scan.ts       erkennt Affiliate-/Amazon-Links im Inhalt → Hinweis automatisch
  lib/disclosure-texts.ts     Standardtexte Affiliate- und Amazon-Hinweis
  components/                 AffiliateLink (einzige Render-Stelle für Affiliate-Links), AffiliateBox,
                              AffiliateDisclosure, InfoBox, Faq, Figure, Table, LegalView, ContentView …
  app/(site)/                 /, /blog/, /[slug]/ (Beiträge, Seiten, Rechtsseiten flach), /category/[slug]/
  app/studio/[[...tool]]/     eingebettetes Sanity Studio
  app/sitemap.ts, robots.ts   neue Sitemap nur mit Whitelist-/Sanity-Inhalten
  app/api/revalidate/         Webhook für ISR
  sanity/schemaTypes/         Datenmodell (siehe unten)
  sanity/structure.ts         Studio-Navigation (Affiliate, Rechtliches, Einstellungen)
scripts/build-seed.mjs        CSV → Sanity-Seed (Basis)
scripts/migrate/              sicherer WordPress-Export, Bildprüfung, Prüfskript, Offline-Test (MIGRATION.md)
seed/relaunch-seed.ndjson     fertiger Seed (54 Dokumente)
```

## URL-Regeln (src/proxy.ts + src/config/url-policy.ts)

| Anfrage | Antwort |
|---|---|
| 32 Whitelist-URLs (ohne `/x/`, `/maler-test-onepager/`) | 200 |
| ohne Slash am Ende / Großbuchstaben | 301 auf `/slug/` |
| 10 Redirects aus `whitelist-redirects.csv` + `/sitemap_index.xml` → `/sitemap.xml`, `/startseite/` → `/` | 301 |
| `/x/`, `/maler-test-onepager/` | 410 (umstellbar in `FLAGGED_PATHS`) |
| `/leben-in-suedostasien/` | 200 mit `noindex` + `X-Robots-Tag`, nicht in Sitemap (umstellbar) |
| `/goods/detail/*`, `/?goods/detail/*`, `/?sitemap-*`, `/sitemap-N.xml`, `/sitemap-views.xml`, Yoast-Sitemaps | 410 |
| `/wp-admin`, `/wp-content/*` (inkl. Uploads), `*.php`, `xmlrpc.php`, Feeds, Datumsarchive | 410 |
| `/tag/*`, `/author/*`, `/page/*` | 410 (umstellbar in `ARCHIVE_RULES`) |
| neue Slugs, die später in Sanity angelegt werden | 200 (Proxy fragt Sanity, 60 s Cache) |
| alles andere | 410 |

Die Entscheidung für die drei markierten Pfade steht in `FLAGGED_PATHS`:
`{ action: 'gone' }`, `{ action: 'redirect', to: '/ziel/' }`, `{ action: 'noindex' }` oder `{ action: 'publish' }`.

## Datenmodell (Sanity)

**Dokumente**
- `post` – Beitrag: Titel, Slug (flach, typübergreifend eindeutig, gesperrt für reservierte/410-Slugs), Teaser, Beitragsbild, Inhalt, Datum, Kategorien, SEO, WordPress-Herkunft
- `page` – Seite (Standard / Länder-Hub / Kontakt); die Startseite wird in den Einstellungen gewählt
- `category` – `/category/{slug}/`
- `legalPage` – Impressum, Datenschutz, Cookie-Richtlinie mit festen IDs; Impressum mit Pflichtfeldern (§ 5 DDG, § 18 Abs. 2 MStV); Affiliate-/Amazon-Abschnitt wird automatisch angehängt
- `affiliatePartner` – Anbieter mit zentraler Partner-ID, optionaler Deeplink-Vorlage, Amazon-Schalter
- `affiliateLink` – jeder Affiliate-Link genau einmal: Partner, URL, Status (aktiv / Partner-ID fehlt / prüfen / deaktiviert)
- `siteSettings` – Name, Startseite, Navigation, Texte für Affiliate- und Amazon-Hinweis

**Inhaltsblöcke (`blockContent`)**: Absatz, H2–H4, Zitat, Listen, Links (extern mit Domain-Prüfung, intern per Referenz, Affiliate per Referenz), `figure` (nur JPG/PNG/WebP/GIF, Alt-Text Pflicht, Bildquelle, „geprüft“-Haken), `infoBox`, `faq`, `affiliateBox`, `table`. Kein HTML, kein iFrame, kein Script.

## Affiliate-Logik

- Affiliate-Links werden ausschließlich über `components/AffiliateLink.tsx` gerendert: immer `rel="sponsored noopener noreferrer"`, `target="_blank"` und Sternchen (*) mit Tooltip „Werbelink“.
- Sicherheitsnetz: Steht eine Affiliate-URL (tpk.lu, amzn.to, klook.com …) als normaler externer Link im Text, warnt das Studio, und das Frontend gibt sie trotzdem als `sponsored` mit Sternchen aus.
- Enthält ein Beitrag mindestens einen Affiliate-Link, erscheint oben automatisch der Hinweis; bei Amazon-Links zusätzlich „Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.“ Der Amazon-Hinweis steht außerdem im Footer und in Impressum/Datenschutz.
- Affiliate-Blöcke tragen die Kennzeichnung „Anzeige“.
