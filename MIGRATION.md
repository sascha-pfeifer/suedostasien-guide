# Inhalte migrieren: WordPress → Sanity

Stand 06.12.2026. Gilt für die Whitelist aus `inventar/whitelist-relaunch.md` mit deinen bestätigten Entscheidungen.

## Kurzfassung

```bash
npm install                 # einmalig, bringt sharp + linkedom mit
npm run seed:build          # Basis-Seed: Partner, Affiliate-Links, Kategorien, Rechtsseiten, Einstellungen
npm run migrate:test        # optional: Offline-Sicherheitstest (ohne Live-Seite), muss „Alle Tests bestanden“ melden
npm run migrate:export      # holt die 23 Inhalte + 28 Bilder, prüft, kodiert neu, schreibt seed/import/
#   → seed/import/bericht.md lesen
# erst wenn die Sanity-Projekt-ID in .env.local steht:
npx sanity login
npm run migrate:import      # = sanity dataset import seed/import/relaunch-import.ndjson production --missing
```

`migrate:export` liest die Live-Seite über die öffentliche WordPress-REST-API, ganz ohne Login. Es braucht nur Internet und Node ≥ 22.12. Das Paket `seed/import/` wird bei jedem Lauf neu erzeugt und steht in `.gitignore`.

## Was genau exportiert wird

| Typ | Anzahl | Hinweis |
|---|---|---|
| Beiträge | 15 von 16 | `/x/` (WP 1126) wird nicht abgefragt → 410 |
| Seiten mit Inhalt | 8 von 13 | Startseite, Kontakt, Leben in Südostasien (noindex), 2 Länder-Hubs, Reisetipps, Remote Work, Über mich |
| Rechtsseiten | 3 | Impressum, Datenschutz, Cookies: **nur Platzhalter**, nichts aus WordPress übernommen |
| `/blog/` | – | feste Route ohne eigenen Inhalt |
| `/maler-test-onepager/` | – | wird nicht abgefragt → 410 |
| Kategorien | 3 | Thailand, Philippinen, Reisetipps. „Uncategorized“ und die zwei leeren werden ignoriert |
| Bilder | 28 | 26 Beitrags- und Inhaltsbilder + Standard-Social-Media-Bild (Media 381) |

Abgefragt wird nur per `include=<WP-IDs>` (`scripts/migrate/config.mjs`). Sitemaps, robots.txt und Listen-Endpunkte werden nie gelesen. Stimmt ein Slug nicht mit der Whitelist überein oder fehlt ein Inhalt, bricht das Skript ab.

## Sicherheitsregeln

**Bilder.** Übernommen wird nur, was ein exportierter Inhalt tatsächlich nutzt. Jede Datei muss alle Prüfungen bestehen, sonst wird sie verworfen und im Bericht genannt:

1. URL liegt unter `/wp-content/uploads/JJJJ/MM/`, der Dateiname enthält nur `A–Z a–z 0–9 . _ -` und hat eine Bild-Endung.
2. Kein `.php`, `.phtml`, `.pht`, `.phar`, `.cgi`, `.pl`, `.sh`, `.js`, `.svg`, `.htaccess`, `.ini` usw. irgendwo im Namen, auch nicht mittendrin (`.php_.jpg`). Die Media-IDs 1135–1139 sind fest gesperrt.
3. MIME-Typ laut WordPress und Content-Type des Servers sind ein Bildtyp.
4. Die Magic Bytes müssen JPEG, PNG, WebP oder GIF ergeben und zur Endung passen.
5. Polyglot-Prüfung: keine Daten nach dem Bildende, nur bekannte PNG-Chunks, kein `<?php`, `<script`, `eval(`, `base64_decode` usw. in der Datei.
6. sharp muss das Bild dekodieren können (max. 40 MP).
7. Neukodierung als WebP (Qualität 82, längste Kante max. 2400 px). EXIF, GPS, ICC und angehängte Daten fallen dabei weg. Die Ausgabe wird noch einmal geprüft.

**Inhalte.** Die HTML-Umwandlung (`scripts/migrate/html-to-portable-text.mjs`) arbeitet mit einer Allowlist. Übernommen werden Absätze, H2–H4 (H1 im Inhalt wird zu H2), Listen, Zitate, Bilder, Tabellen und Buttons. Gruppen mit Hintergrund werden zu Infoboxen. Alles andere wird verworfen, darunter `<script>`, `<iframe>`, `<form>`, `on*`-Attribute, `style` und `javascript:`-Links.

**Links.**
- Interne Links werden zu Sanity-Referenzen. Alte lange Slugs laufen über die 301-Tabelle (z. B. `/zweiter-beitrag-erstellen/` → Packliste). Ziele außerhalb der Whitelist (`/x/`, `/goods/…`, `/wp-content/…`) werden entfernt, der Linktext bleibt stehen.
- Affiliate-Links werden nur übernommen, wenn sie in `whitelist-affiliate.csv` stehen. Sie werden zu Referenzen auf das zentrale Affiliate-Link-Dokument. Buttons werden zu Affiliate-Blöcken, Links im Fließtext zu Affiliate-Markierungen. `rel="sponsored"` und das Sternchen setzt das Frontend.
- Externe Links auf Domains, die nicht auf der Allowlist stehen, bleiben erhalten, erscheinen aber im Bericht als „bitte prüfen“.

**Abschlussprüfung** (`npm run migrate:verify`, läuft beim Export automatisch mit):
- genau 15 Beiträge, 8 Seiten, 3 Rechtsseiten und 3 Kategorien
- keine WP-ID 1126 oder 1214
- `/leben-in-suedostasien/` ist noindex, Slugs sind eindeutig
- nur erlaubte Blocktypen, Styles und Marks
- alle Referenzen sind auflösbar
- jedes Bild ist eine echte WebP-Datei in `seed/import/assets/` und hat einen Alt-Text
- keine Affiliate-URL als normaler Link
- keine Treffer für `goods/detail`, `.php`, `base64`, `eval(`, `<script`, `<iframe`, `javascript:` oder `wp-content/uploads`

## Bestätigte Werte (eingearbeitet)

| Punkt | Umsetzung |
|---|---|
| `/x/`, `/maler-test-onepager/` | 410 (`FLAGGED_PATHS` in `src/config/url-policy.ts`), werden nicht exportiert |
| `/leben-in-suedostasien/` | wird exportiert, `seo.noindex = true`, nicht in der Sitemap |
| Travelpayouts-Marker | `755468` bei Klook, Kiwi.com, Aviasales und Yesim |
| Amazon-Tracking-ID | `suedostasie0a-21` (die 3 `amzn.to`-Kurzlinks bleiben, sie enthalten die ID bereits) |
| Klook-Fährenlink (Transport-Beitrag) | auf den Travelpayouts-Kurzlink `klook.tpk.lu/SEjpeYV2` umgestellt. Am 06.12.2026 geprüft: Er landet mit `aff_pid=755468` auf genau derselben Klook-Fährenseite. Status „Aktiv“ |
| Klook-Zug- und Flughafen-Transfer-Link | Status „Prüfen“. Für diese zwei Ziele gibt es noch keinen Travelpayouts-Link, und die tp.media-Deeplink-Parameter (Projekt-ID usw.) stehen nur in deinem Dashboard. So geht es: Travelpayouts → Tools → Links → die Klook-URL einfügen → den erzeugten `klook.tpk.lu`-Link im Studio als Ziel-URL eintragen und den Status auf „Aktiv“ setzen. Das dauert etwa 2 Minuten. Bis dahin gibt das Frontend die Klook-URL mit `rel="sponsored"` aus, aber ohne Provision |
| Impressum, Datenschutz, Cookies | saubere Gliederung, jeder offene Punkt beginnt mit „⚠ PLATZHALTER –“. Die Impressums-Pflichtfelder sind ebenfalls als PLATZHALTER markiert. Die alten e-recht24- und Complianz-Texte wurden bewusst nicht übernommen |
| Sanity-Projekt-ID | bleibt `platzhalter-projekt-id` in `.env.example`, du trägst sie in `.env.local` ein |

## Probelauf gegen die Live-Seite (06.12.2026)

Der Konverter wurde gegen die echten Inhalte der Live-Seite geprüft (REST-API, gleiche WP-IDs):

- **Alle 23 Inhalte vollständig umgewandelt.** Die Wortzahl stimmt mit dem Original überein. Kleine Differenzen entstehen nur, weil Infobox- und Button-Texte separat gezählt werden.
- **Bausteine:** 761 Absätze, 140 H2, 92 H3, 4 H4, 329 Listenpunkte, 26 Bilder, 3 Tabellen, 4 Infoboxen, 14 Affiliate-Blöcke.
- **Unerwünschtes:** kein Script, kein iFrame, kein Event-Handler, kein Link auf ein Ziel außerhalb der Whitelist. Externe Links gehen nur auf allowlistete Domains (Auswärtiges Amt).
- **Einzige Meldung:** Die Startseite hat zwei H1, beide werden zu H2.
- **Alle 28 Bilder sind echte JPEG- bzw. PNG-Dateien.** Sie lassen sich dekodieren, haben keine angehängten Daten und keine verdächtigen Byte-Folgen. Die 5 bekannten Webshell-Uploads werden von keinem Inhalt referenziert.
- **Herkunftsnachweis der KI-Bilder:** Die 15 PNG-Bilder tragen einen C2PA-Herkunftsnachweis (Chunk `caBX`, typisch für KI-generierte Bilder). Er ist harmlos und fällt bei der Neukodierung weg. Wo die Bilder KI-generiert sind, kennzeichnest du das weiterhin im Text, wie bisher („KI-generiertes Symbolbild“).
- **Offline-Test** (`npm run migrate:test`): getarnte PHP-Datei, Text als `.jpg`, Polyglot-JPEG, PNG mit angehängten Daten, SVG und gesperrte ID 1135 werden alle verworfen. `<script>`, `<iframe>`, `onclick`, `javascript:`- und Spam-Links landen nicht im Ergebnis. EXIF wird entfernt.

## Nach dem Export im Studio nacharbeiten

- **Alt-Texte:** Bei 4 Bildern fehlt der Alt-Text sowohl im Inhalt als auch in der Mediathek (Media 82, 86, 89 auf der Startseite und 174 in „Philippinen für Anfänger“). Bei allen anderen wird der Alt-Text aus der Mediathek ergänzt. Das Skript setzt vorläufig „<Titel> – Bild“. Die Stellen stehen im Bericht unter `[todo]`.
- **Bildquelle:** Pixabay und Pexels werden am Dateinamen erkannt, Handyfotos (`20260709_181121…`) gelten als „Eigenes Foto“. Bei den übrigen Bildern (die KI-PNGs) bitte die Quelle eintragen und das Bild anschließend als „geprüft“ markieren.
- **Meta-Descriptions:** Wo sie in WordPress fehlten (Kategorien, einige Seiten), meldet der Bericht `[todo]`.
- **Doppelte Inhalte:** Die Startseite hat ihr altes Titelbild im Inhalt. Die Länder-Hubs und die Beiträge „Thailand/Philippinen für Einsteiger“ bleiben inhaltlich wie bisher, das Thema Kannibalisierung ist damit noch offen.

## Import-Hinweise

- `--missing` überschreibt nie bestehende Dokumente. Für den Erstimport in ein leeres Dataset ist das richtig. Falls du vorher schon `npm run seed:import` (nur Hüllen) ausgeführt hast, importiere einmal mit `--replace` statt `--missing`, damit die Hüllen durch die vollständigen Inhalte ersetzt werden.
- Bilder stehen als `_sanityAsset: "image@file:///…/seed/import/assets/…webp"` mit absolutem Pfad im NDJSON. Exportiere und importiere deshalb auf demselben Rechner im selben Ordner. Wenn du den Ordner verschiebst, `npm run migrate:export` einfach neu laufen lassen.
- Nach dem Import: im Studio unter Affiliate → „Links mit offenen Punkten“ die zwei Klook-Links erledigen und im Bereich „Rechtliches“ die Platzhalter ersetzen. Danach in Vision prüfen: `*[_type in ["post","page"] && (body[].children[].text match "*goods*" || body[].children[].text match "*.php*")]` muss leer sein.

## Dateien

```
scripts/build-seed.mjs                     Basis-Seed (jetzt mit Marker, Amazon-ID, Klook-Zuordnung, Rechtstext-Platzhaltern)
scripts/migrate/config.mjs                 Whitelist-IDs, Entscheidungen, Sicherheitsregeln
scripts/migrate/export-wp.mjs              Export → seed/import/
scripts/migrate/html-to-portable-text.mjs  HTML → Portable Text (Allowlist)
scripts/migrate/image-safety.mjs           Bildprüfung + Neukodierung
scripts/migrate/verify.mjs                 Abschlussprüfung des Pakets
scripts/migrate/test/offline-test.mjs      Sicherheitstest gegen lokalen WordPress-Mock
```
