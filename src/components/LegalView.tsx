import { PortableTextBody } from './PortableTextBody'
import { DEFAULT_AMAZON_DISCLOSURE } from '@/lib/disclosure-texts'
import type { ContentDoc, Settings } from '@/lib/types'

/**
 * Rechtsseiten. Impressum-Pflichtangaben kommen aus strukturierten Feldern,
 * der Affiliate-/Amazon-Abschnitt wird zentral aus den Einstellungen ergänzt.
 */
export function LegalView({ doc, settings }: { doc: ContentDoc; settings: Settings | null }) {
  const i = doc.impressum
  const showAffiliate = doc.legalType !== 'cookies' && doc.includeAffiliateSection !== false
  return (
    <article className="prose prose-stone mx-auto max-w-3xl px-4 py-10">
      <h1>{doc.title}</h1>

      {doc.legalType === 'impressum' && (
        <section>
          <h2>Angaben gemäß § 5 DDG</h2>
          <p>
            {i?.name || '[PLATZHALTER: Name]'}
            <br />
            {i?.street || '[PLATZHALTER: Straße und Hausnummer]'}
            <br />
            {i?.zipCity || '[PLATZHALTER: PLZ und Ort]'}
            {i?.country ? (
              <>
                <br />
                {i.country}
              </>
            ) : null}
          </p>
          <h3>Kontakt</h3>
          <p>
            E-Mail: {i?.email ? <a href={`mailto:${i.email}`}>{i.email}</a> : '[PLATZHALTER: E-Mail]'}
            {i?.phone && (
              <>
                <br />
                Telefon: {i.phone}
              </>
            )}
          </p>
          {i?.vatId && (
            <>
              <h3>Umsatzsteuer-ID</h3>
              <p>Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: {i.vatId}</p>
            </>
          )}
          <h3>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h3>
          <p className="whitespace-pre-line">
            {i?.responsibleMStV || [i?.name, i?.street, i?.zipCity].filter(Boolean).join('\n') || '[PLATZHALTER]'}
          </p>
        </section>
      )}

      <PortableTextBody value={doc.body} />

      {showAffiliate && (
        <section>
          <h2>Affiliate-Links und Amazon-Partnerprogramm</h2>
          {settings?.legalAffiliateSection?.length ? (
            <PortableTextBody value={settings.legalAffiliateSection} />
          ) : (
            <p>
              Diese Website enthält Affiliate-Links (Werbelinks), die mit einem Sternchen (*) gekennzeichnet sind.
              Kommt über einen solchen Link eine Buchung oder ein Kauf zustande, erhalte ich vom jeweiligen Anbieter
              eine Provision. Für dich entstehen dadurch keine Mehrkosten. [PLATZHALTER: Partnerprogramme und
              Datenverarbeitung in der Datenschutzerklärung ergänzen und rechtlich prüfen lassen.]
            </p>
          )}
          <p>{settings?.amazonDisclosure || DEFAULT_AMAZON_DISCLOSURE}</p>
        </section>
      )}

      {doc.lastReviewed && (
        <p className="text-sm text-stone-500">Stand: {new Date(doc.lastReviewed).toLocaleDateString('de-DE')}</p>
      )}
    </article>
  )
}
