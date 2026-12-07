import { DEFAULT_AFFILIATE_DISCLOSURE, DEFAULT_AMAZON_DISCLOSURE } from '@/lib/disclosure-texts'

/** Sichtbarer Hinweis oben in Beiträgen/Seiten mit Affiliate-Links. */
export function AffiliateDisclosure({
  hasAffiliate,
  hasAmazon,
  text,
  amazonText,
}: {
  hasAffiliate: boolean
  hasAmazon: boolean
  text?: string
  amazonText?: string
}) {
  if (!hasAffiliate) return null
  return (
    <div role="note" className="not-prose my-6 rounded-2xl border border-[#E6DAC6] bg-[#F3ECE0]/70 p-5 text-sm text-stone-700">
      <p>
        <strong>Hinweis: </strong>
        {text || DEFAULT_AFFILIATE_DISCLOSURE}
      </p>
      {hasAmazon && <p className="mt-2">{amazonText || DEFAULT_AMAZON_DISCLOSURE}</p>}
    </div>
  )
}
