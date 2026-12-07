import Link from 'next/link'
import { AffiliateDisclosure } from './AffiliateDisclosure'
import { Figure } from './Figure'
import { PortableTextBody } from './PortableTextBody'
import { ScrollReveal } from './ScrollReveal'
import { scanAffiliate } from '@/lib/affiliate-scan'
import type { ContentDoc, Settings } from '@/lib/types'

const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'Europe/Berlin' })

/** Darstellung für Beiträge und Seiten inkl. automatischem Affiliate-Hinweis. */
export function ContentView({ doc, settings }: { doc: ContentDoc; settings: Settings | null }) {
  const { hasAffiliate, hasAmazon } = scanAffiliate(doc.body)
  const isPost = doc._type === 'post'

  return (
    <article className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
      <ScrollReveal>
        <header className="mb-10 rounded-3xl border border-[#E6DAC6] bg-[#F3ECE0]/70 p-6 shadow-sm md:p-10">
          {isPost && doc.categories?.length ? (
            <p className="mb-3 inline-flex flex-wrap items-center gap-1.5 rounded-full bg-[#133A2A]/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#133A2A] uppercase">
              {doc.categories.map((c, i) => (
                <span key={c.slug}>
                  {i > 0 && ' · '}
                  <Link href={`/category/${c.slug}/`} className="hover:text-[#D97706]">
                    {c.title}
                  </Link>
                </span>
              ))}
            </p>
          ) : null}

          <h1 className="max-w-4xl text-3xl font-extrabold leading-tight tracking-tight text-[#133A2A] md:text-5xl">
            {doc.title}
          </h1>

          {isPost && doc.publishedAt && (
            <p className="mt-3 text-sm text-stone-600">
              <time dateTime={doc.publishedAt}>{dateFmt.format(new Date(doc.publishedAt))}</time>
              {doc.updatedAt && (
                <>
                  {' · aktualisiert '}
                  <time dateTime={doc.updatedAt}>{dateFmt.format(new Date(doc.updatedAt))}</time>
                </>
              )}
            </p>
          )}

          {doc.intro && (
            <p className="mt-4 max-w-3xl text-lg leading-relaxed text-stone-700 md:text-xl">
              {doc.intro}
            </p>
          )}

          {!isPost && (
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#guide-inhalt"
                className="rounded-full bg-[#133A2A] px-5 py-2.5 text-sm font-semibold text-[#FAF6EF] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#1B4D38]"
              >
                Direkt zum Guide
              </a>
              <Link
                href="/blog/"
                className="rounded-full border border-[#133A2A]/25 bg-[#FAF6EF] px-5 py-2.5 text-sm font-semibold text-[#133A2A] transition hover:-translate-y-0.5 hover:border-[#D97706] hover:text-[#B45309]"
              >
                Alle Beiträge im Blog
              </Link>
            </div>
          )}
        </header>
      </ScrollReveal>

      <ScrollReveal delay={0.08}>
        <AffiliateDisclosure
          hasAffiliate={hasAffiliate}
          hasAmazon={hasAmazon}
          text={settings?.affiliateDisclosure}
          amazonText={settings?.amazonDisclosure}
        />
      </ScrollReveal>

      {Boolean(doc.mainImage?.asset) && (
      <ScrollReveal delay={0.12}>
        <div className="my-8 overflow-hidden rounded-3xl border border-[#E6DAC6] bg-[#F3ECE0] shadow-sm">
          <Figure
            value={doc.mainImage}
            priority
            sizes="(min-width: 1280px) 1216px, 100vw"
            className="m-0"
            imageClassName="max-h-[34rem] w-full object-cover"
            captionClassName="px-4 py-2 text-xs text-stone-500"
          />
        </div>
      </ScrollReveal>
      )}

      <ScrollReveal delay={0.16}>
        <div
          id="guide-inhalt"
          className="scroll-mt-24 rounded-3xl border border-[#E6DAC6]/80 bg-[#FAF6EF] p-6 shadow-xs md:p-10"
        >
          <div className="prose prose-stone mx-auto max-w-3xl md:prose-lg prose-headings:text-[#133A2A] prose-a:text-[#1B4D38] prose-a:decoration-[#D97706] hover:prose-a:text-[#D97706]">
            <PortableTextBody value={doc.body} />
          </div>
        </div>
      </ScrollReveal>
    </article>
  )
}