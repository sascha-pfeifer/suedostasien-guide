import type { StructureResolver } from 'sanity/structure'

/** Feste Dokument-IDs für Singletons und Rechtsseiten. */
export const FIXED_IDS = {
  settings: 'siteSettings',
  impressum: 'legal-impressum',
  datenschutz: 'legal-datenschutz',
  cookies: 'legal-cookies',
} as const

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Südostasien-Guide')
    .items([
      S.documentTypeListItem('post').title('Beiträge'),
      S.documentTypeListItem('page').title('Seiten'),
      S.documentTypeListItem('category').title('Kategorien'),
      S.divider(),
      S.listItem()
        .title('Affiliate')
        .child(
          S.list()
            .title('Affiliate')
            .items([
              S.documentTypeListItem('affiliatePartner').title('Partner & Partner-IDs'),
              S.documentTypeListItem('affiliateLink').title('Alle Affiliate-Links'),
              S.listItem()
                .title('⚠ Links mit offenen Punkten')
                .child(
                  S.documentList()
                    .title('Partner-ID fehlt / prüfen')
                    .filter('_type == "affiliateLink" && status in ["missingPartnerId", "review"]'),
                ),
            ]),
        ),
      S.listItem()
        .title('Rechtliches')
        .child(
          S.list()
            .title('Rechtliches')
            .items([
              S.listItem().title('Impressum').child(S.document().schemaType('legalPage').documentId(FIXED_IDS.impressum)),
              S.listItem()
                .title('Datenschutzerklärung')
                .child(S.document().schemaType('legalPage').documentId(FIXED_IDS.datenschutz)),
              S.listItem()
                .title('Cookie-Richtlinie (EU)')
                .child(S.document().schemaType('legalPage').documentId(FIXED_IDS.cookies)),
            ]),
        ),
      S.divider(),
      S.listItem().title('Einstellungen').child(S.document().schemaType('siteSettings').documentId(FIXED_IDS.settings)),
    ])
