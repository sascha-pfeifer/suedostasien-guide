# Übersicht: Sanity-Schema und Next.js-Gerüst

Stand 04.12.2026. Ablage: `relaunch/` im Projektordner (noch kein Git-Repo, kein Push). Getestet: `tsc` ohne Fehler, `next build` erfolgreich, `sanity schema validate` ohne Fehler und Warnungen, Statuscodes per curl gegen `next start` geprüft.

Versionen (npm, Stand heute): Next.js 16.5.0, React 19.3, Tailwind CSS 4.3.5, Sanity 6.27.0, next-sanity 13.5.2, TypeScript 6.0. In Next.js 16 heißt die Middleware `proxy.ts`.

## Angelegt

**Sanity-Schemas** (`src/sanity/schemaTypes/`)
- Dokumente: `post`, `page`, `category`, `legalPage` (Impressum, Datenschutz, Cookie-Richtlinie), `affiliatePartner`, `affiliateLink`, `siteSettings`
- Blöcke: `blockContent` mit H2–H4, Absatz, Zitat, Listen, `figure` (geprüfte Bilder, kein SVG, Alt-Text Pflicht), `infoBox`, `faq`, `affiliateBox`, `table`
- Link-Arten: `externalLink` (warnt bei Affiliate-URLs und unbekannten Domains), `internalLink`, `affiliateLinkMark`
- Hilfsobjekte: `seo`, `legacyInfo` (WP-ID, alter Pfad)
- Studio-Navigation mit Bereichen „Affiliate“ (inkl. Liste „Links mit offenen Punkten“), „Rechtliches“ und „Einstellungen“

**Next.js** (`src/`)
- `proxy.ts` + `config/url-policy.ts`: Whitelist, 10 Redirects als 301, 410 für Spam und Nicht-Bestand, konfigurierbare markierte Pfade
- Routen: `/`, `/blog/`, `/[slug]/` (Beiträge, Seiten, Rechtsseiten flach wie in WordPress), `/category/[slug]/`, `/studio/`, `/sitemap.xml`, `/robots.txt`, `/api/revalidate`
- Komponenten für alle Blöcke, automatischer Affiliate- und Amazon-Hinweis, Impressum aus Pflichtfeldern

**Seed** (`seed/relaunch-seed.ndjson`, erzeugt von `scripts/build-seed.mjs`): 6 Partner, 18 Affiliate-Links (19 Links, SafetyWing doppelt), 3 Kategorien, 15 Beitrags- und 8 Seiten-Hüllen mit WP-ID und SEO-Titel, 3 Rechtsseiten, Einstellungen. `/x/` und `/maler-test-onepager/` sind nicht enthalten.

## Markierte Pfade (Voreinstellung, in `src/config/url-policy.ts` → `FLAGGED_PATHS` änderbar)

| Pfad | Voreinstellung | Grund |
|---|---|---|
| `/x/` | 410 | vermutlich Hack-Artefakt |
| `/maler-test-onepager/` | 410 | leere Testseite |
| `/leben-in-suedostasien/` | noindex, nicht in Sitemap | Platzhalter-Text |

Keiner der drei steht in `whitelist-redirects.csv`, daher gibt es keinen Redirect.

## Das musst du noch ergänzen

1. **Sanity-Projekt-ID**: Projekt auf sanity.io anlegen, dann `NEXT_PUBLIC_SANITY_PROJECT_ID` in `.env.local` und in Vercel setzen (Platzhalter `platzhalter-projekt-id`). Dazu CORS-Origins und den Webhook anlegen (siehe README).
2. **`SANITY_REVALIDATE_SECRET`** und für den Import ein **`SANITY_API_WRITE_TOKEN`** setzen.
3. **Klook (Travelpayouts)**: Marker 755468 ist eingetragen, der Fähren-Link läuft über den geprüften Kurzlink `klook.tpk.lu/SEjpeYV2`. Für Zug und Flughafen-Transfer in Travelpayouts → Tools → Links je einen Link erzeugen und im Studio eintragen (siehe `MIGRATION.md`).
4. **Partner-IDs**: erledigt (Travelpayouts 755468, Amazon suedostasie0a-21, SafetyWing 26589431).
5. **Impressum**: Name, Anschrift, E-Mail, Telefon, ggf. USt-IdNr. und Verantwortlichen nach § 18 Abs. 2 MStV eintragen. Das Studio markiert alle verbliebenen PLATZHALTER.
6. **Datenschutzerklärung und Cookie-Richtlinie**: vollständige Texte einfügen, inklusive Abschnitt zu den Partnerprogrammen (Travelpayouts, Amazon, SafetyWing). Den Standardtext für den automatischen Affiliate-Abschnitt unter Einstellungen anpassen und rechtlich prüfen lassen.
7. **Markierte Pfade**: bestätigt am 06.12.2026 (`/x/` und `/maler-test-onepager/` → 410, `/leben-in-suedostasien/` → noindex).
8. **Startseite** in den Einstellungen verknüpfen (der Seed setzt sie schon auf die Seite mit WP-ID 9).
9. **Inhalte importieren**: Export-Pipeline ist fertig, siehe `MIGRATION.md` (`npm run migrate:export`, danach `npm run migrate:import`, sobald die Projekt-ID steht).
10. **Vor Go-live**: prüfen, ob die bestehenden Weiterleitungen heute 301 oder 302 sind (laut Inventar noch offen), und die Entscheidung zu Tag-Archiven treffen (derzeit 410, umstellbar in `ARCHIVE_RULES`).
