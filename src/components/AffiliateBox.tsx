import { AffiliateAnchor } from './AffiliateLink'
import type { ResolvedAffiliateLink } from '@/lib/types'

export function AffiliateBox({
  value,
}: {
  value: { title?: string; text?: string; layout?: 'buttons' | 'list'; links?: (ResolvedAffiliateLink | null)[] }
}) {
  const links = (value.links ?? []).filter((l): l is ResolvedAffiliateLink => !!l && l.status !== 'disabled')
  if (!links.length) return null
  return (
    <aside className="not-prose my-8 rounded-xl border border-amber-200 bg-amber-50 p-5" aria-label="Werbung / Affiliate-Links">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-800">Anzeige</p>
      {value.title && <p className="mb-1 text-lg font-semibold text-stone-900">{value.title}</p>}
      {value.text && <p className="mb-4 text-stone-700">{value.text}</p>}
      {value.layout === 'list' ? (
        <ul className="list-disc space-y-1 pl-5">
          {links.map((l) => (
            <li key={l._id}>
              <AffiliateAnchor link={l} className="text-teal-800 underline">
                {l.label}
              </AffiliateAnchor>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-wrap gap-3">
          {links.map((l) => (
            <AffiliateAnchor
              key={l._id}
              link={l}
              className="inline-flex items-center rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
            >
              {l.label}
            </AffiliateAnchor>
          ))}
        </div>
      )}
    </aside>
  )
}
