import { PortableTextBody } from './PortableTextBody'
import type { Body } from '@/lib/types'

export function Faq({ value }: { value: { title?: string; items?: { _key: string; question: string; answer?: Body }[] } }) {
  if (!value.items?.length) return null
  return (
    <section className="my-10">
      {value.title && <h2>{value.title}</h2>}
      <div className="not-prose divide-y divide-stone-200 rounded-xl border border-stone-200">
        {value.items.map((item) => (
          <details key={item._key} className="group p-4">
            <summary className="cursor-pointer list-none font-semibold text-stone-900 marker:hidden">
              {item.question}
            </summary>
            <div className="prose prose-stone mt-3 max-w-none">
              <PortableTextBody value={item.answer} />
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}
