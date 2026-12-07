import Link from 'next/link'
import { AffiliateDisclosure } from './AffiliateDisclosure'
import { Figure } from './Figure'
import { PortableTextBody } from './PortableTextBody'
import { ScrollReveal } from './ScrollReveal'
import { scanAffiliate } from '@/lib/affiliate-scan'
import { splitHomeBody, type HomeGroup, type HomeSection } from '@/lib/home-sections'
import type { Body, ContentDoc, Settings } from '@/lib/types'

/** Schnelleinstiege im Hero – dieselben Ziele wie in der Hauptnavigation. */
const ENTRY_POINTS = [
  { href: '/thailand-fur-einsteiger/', icon: '🛕', title: 'Thailand', text: 'Der einfache Start' },
  { href: '/philippinen-fuer-anfaenger/', icon: '🏝️', title: 'Philippinen', text: 'Inseln & Natur' },
  { href: '/reisetipps-suedostasien/', icon: '🧳', title: 'Reisetipps', text: 'Gut vorbereitet' },
  { href: '/remote-work-suedostasien/', icon: '💻', title: 'Remote Work', text: 'Arbeiten unterwegs' },
]

const HEADING =
  '[&_:is(h2,h3,h4)]:font-extrabold [&_:is(h2,h3,h4)]:tracking-tight [&_:is(h2,h3,h4)]:text-balance'
const TEXT = 'space-y-3 leading-relaxed [&_a]:font-semibold [&_a]:underline [&_a]:decoration-[#D97706] [&_a]:underline-offset-4'
const BUTTONS =
  '[&_a]:inline-flex [&_a]:items-center [&_a]:rounded-full [&_a]:border [&_a]:border-[#133A2A]/20 [&_a]:bg-white/70 [&_a]:px-5 [&_a]:py-2.5 [&_a]:text-sm [&_a]:font-semibold [&_a]:text-[#133A2A] [&_a]:transition-colors [&_a:hover]:border-[#133A2A] [&_a:hover]:bg-[#133A2A] [&_a:hover]:text-[#FAF6EF]'

function Heading({ value, className = '' }: { value: HomeSection['heading']; className?: string }) {
  if (!value) return null
  return (
    <div className={`${HEADING} ${className}`}>
      <PortableTextBody value={[value] as Body} />
    </div>
  )
}

function Text({ value, className = '' }: { value: Body; className?: string }) {
  if (!value.length) return null
  return (
    <div className={`${TEXT} ${className}`}>
      <PortableTextBody value={value} />
    </div>
  )
}

function Links({ value, className = '' }: { value: Body; className?: string }) {
  if (!value.length) return null
  return (
    <div className={`flex flex-wrap gap-2.5 ${BUTTONS} ${className}`}>
      <PortableTextBody value={value} />
    </div>
  )
}

/** Bildkarte (zu zweit nebeneinander) oder breites Bild-Text-Modul (einzeln). */
function Feature({ section, wide }: { section: HomeSection; wide: boolean }) {
  return (
    <div
      className={`group flex h-full flex-col overflow-hidden rounded-[2rem] border border-[#E6DAC6] bg-[#F3ECE0] p-3 shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-[#133A2A]/10 ${wide ? 'lg:grid lg:grid-cols-[1.15fr_1fr] lg:items-center' : ''}`}
    >
      <Figure
        value={section.figure}
        sizes={wide ? '(min-width: 1024px) 660px, 100vw' : '(min-width: 1280px) 590px, (min-width: 768px) 50vw, 100vw'}
        className="m-0"
        // Breites Modul: linksbündig zuschneiden, damit Schrift am linken Bildrand ganz bleibt
        imageClassName={`aspect-[3/2] w-full rounded-3xl object-cover ${wide ? 'object-left' : ''}`}
        captionClassName="mt-2 px-2 text-xs text-stone-500"
      />
      <div className={`flex flex-1 flex-col p-4 md:p-6 ${wide ? 'lg:p-10' : ''}`}>
        <Heading value={section.heading} className="text-2xl text-[#133A2A] md:text-3xl" />
        <Text value={section.text} className="mt-3 text-stone-700" />
        <Links value={section.links} className="mt-auto pt-6" />
      </div>
    </div>
  )
}

/** Kompakte Themenkarte. Bei genau einem Link ist die ganze Karte klickbar. */
function TopicCard({ section, wide }: { section: HomeSection; wide: boolean }) {
  const single = section.links.length === 1
  return (
    <div
      className={`relative flex h-full flex-col rounded-3xl border border-[#E6DAC6] bg-white/60 p-7 shadow-xs transition duration-300 ${single ? 'hover:-translate-y-1 hover:border-[#D97706] hover:shadow-lg hover:shadow-[#133A2A]/10' : ''} ${wide ? 'md:p-10 lg:grid lg:grid-cols-2 lg:items-center lg:gap-10' : ''}`}
    >
      <div>
        <span aria-hidden className="mb-4 block h-1 w-10 rounded-full bg-[#D97706]" />
        <Heading value={section.heading} className="text-xl text-[#133A2A] md:text-2xl" />
        <Text value={section.text} className="mt-3 text-stone-700" />
      </div>
      <Links
        value={section.links}
        className={`mt-auto ${wide ? 'pt-6 lg:mt-0 lg:justify-end lg:pt-0' : 'pt-6'} ${single ? '[&_a]:after:absolute [&_a]:after:inset-0 [&_a]:after:rounded-3xl' : ''}`}
      />
    </div>
  )
}

/** Abschnitt mit Aufzählung: nummerierte Magazin-Liste. */
function ReadingList({ section }: { section: HomeSection }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-12">
      <div>
        <span aria-hidden className="mb-4 block h-1 w-10 rounded-full bg-[#D97706]" />
        <Heading value={section.heading} className="text-3xl text-[#133A2A] md:text-4xl" />
        <Text value={section.text} className="mt-4 text-stone-700" />
        <Links value={section.links} className="mt-6" />
      </div>
      <div className="[counter-reset:beitrag] [&_a]:flex [&_a]:h-full [&_a]:items-center [&_a]:justify-between [&_a]:gap-3 [&_a]:after:text-[#D97706] [&_a]:after:content-['→'] [&_li]:flex [&_li]:items-center [&_li]:gap-4 [&_li]:rounded-2xl [&_li]:border [&_li]:border-[#E6DAC6] [&_li]:bg-white/60 [&_li]:p-4 [&_li]:font-semibold [&_li]:text-[#133A2A] [&_li]:transition-colors [&_li]:[counter-increment:beitrag] [&_li]:before:text-2xl [&_li]:before:font-extrabold [&_li]:before:text-[#B45309] [&_li]:before:content-[counter(beitrag,decimal-leading-zero)] [&_li:hover]:border-[#D97706] [&_li:hover]:bg-white [&_li>a]:flex-1 [&_ul]:grid [&_ul]:gap-3 [&_ul]:sm:grid-cols-2">
        <PortableTextBody value={section.list} />
      </div>
    </div>
  )
}

/** Längerer Fließtext (z. B. „Warum dieser Blog?“) als dunkles Panel. */
function Story({ section }: { section: HomeSection }) {
  return (
    <div className="rounded-[2rem] bg-[#133A2A] px-6 py-10 text-[#FAF6EF] shadow-xl shadow-[#133A2A]/20 md:px-14 md:py-16">
      <div className="mx-auto max-w-3xl">
        <span aria-hidden className="mb-5 block h-1 w-12 rounded-full bg-[#D97706]" />
        <Heading value={section.heading} className="text-3xl md:text-4xl" />
        <Text value={section.text} className="mt-5 text-lg text-[#FAF6EF]/90" />
        <Links
          value={section.links}
          className="mt-8 [&_a]:!border-[#D97706] [&_a]:!bg-[#D97706] [&_a]:!text-[#1C1917] [&_a:hover]:!bg-[#F59E0B]"
        />
      </div>
    </div>
  )
}

function Group({ group }: { group: HomeGroup }) {
  const { sections } = group
  if (group.kind === 'feature' || group.kind === 'card') {
    const single = sections.length === 1
    const cols = single ? '' : sections.length === 2 || group.kind === 'feature' ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
    return (
      <div className={`grid gap-6 lg:gap-8 ${cols}`}>
        {sections.map((s, i) => (
          <ScrollReveal key={s.key} delay={(i % 3) * 0.08} className="h-full">
            {group.kind === 'feature' ? <Feature section={s} wide={single} /> : <TopicCard section={s} wide={single} />}
          </ScrollReveal>
        ))}
      </div>
    )
  }
  return (
    <>
      {sections.map((s) => (
        <ScrollReveal key={s.key}>
          {group.kind === 'list' ? (
            <ReadingList section={s} />
          ) : group.kind === 'story' ? (
            <Story section={s} />
          ) : group.kind === 'title' ? (
            <Heading value={s.heading} className="text-center text-3xl text-[#133A2A] md:text-4xl" />
          ) : (
            <div className="prose prose-stone mx-auto max-w-3xl prose-headings:text-[#133A2A] prose-a:text-[#1B4D38] prose-a:decoration-[#D97706]">
              <PortableTextBody value={s.raw} />
            </div>
          )}
        </ScrollReveal>
      ))}
    </>
  )
}

export function HomeView({ doc, settings }: { doc: ContentDoc; settings: Settings | null }) {
  const { hasAffiliate, hasAmazon } = scanAffiliate(doc.body)
  const [headline, ...rest] = doc.title.split(' | ')
  const subline = rest.join(' | ')
  const { lead, groups } = splitHomeBody(doc.body, headline)
  const intro = doc.intro || (lead.length ? null : settings?.siteDescription)

  return (
    <article className="mx-auto max-w-7xl px-5 pt-6 pb-4 md:px-8 md:pt-10">
      <header className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        <div className="animate-hero">
          <p className="mb-5 flex items-center gap-3 text-xs font-bold tracking-[0.2em] text-[#B45309] uppercase">
            <span aria-hidden className="h-px w-10 bg-[#D97706]" />
            Reise- &amp; Entdeckermagazin
          </p>
          <h1 className="text-4xl leading-[1.08] font-extrabold tracking-tight text-balance text-[#133A2A] md:text-5xl xl:text-6xl">
            {headline}
            {subline && (
              <span className="mt-4 block text-xl font-semibold tracking-normal text-[#B45309] md:text-2xl">
                {subline}
              </span>
            )}
          </h1>
          {intro && <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-700">{intro}</p>}
          <Text value={lead} className="mt-6 max-w-xl text-lg text-stone-700" />
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#guide-inhalt"
              className="rounded-full bg-[#133A2A] px-7 py-3.5 font-semibold text-[#FAF6EF] shadow-lg shadow-[#133A2A]/20 transition hover:-translate-y-0.5 hover:bg-[#1B4D38]"
            >
              Jetzt entdecken ↓
            </a>
            <Link
              href="/blog/"
              className="rounded-full border-2 border-[#D97706] px-7 py-3 font-semibold text-[#133A2A] transition hover:-translate-y-0.5 hover:bg-[#D97706] hover:text-[#1C1917]"
            >
              Alle Beiträge im Blog
            </Link>
          </div>
        </div>

        {Boolean(doc.mainImage?.asset) && (
          <div className="animate-hero relative [animation-delay:120ms]">
            <div aria-hidden className="absolute inset-0 translate-x-2 translate-y-2 rounded-[2.25rem] border-2 border-[#D97706]/60 md:translate-x-4 md:translate-y-4" />
            <div className="relative rounded-[2.25rem] border border-[#E6DAC6] bg-white p-2.5 shadow-2xl shadow-[#133A2A]/15 md:p-3.5">
              <Figure
                value={doc.mainImage}
                priority
                sizes="(min-width: 1280px) 620px, (min-width: 1024px) 50vw, 100vw"
                className="m-0"
                imageClassName="aspect-[4/3] w-full rounded-[1.6rem] object-cover"
                captionClassName="mt-2 px-2 text-xs text-stone-500"
              />
            </div>
          </div>
        )}
      </header>

      <nav aria-label="Schnelleinstieg" className="mt-12 md:mt-16">
        <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          {ENTRY_POINTS.map((e) => (
            <li key={e.href}>
              <Link
                href={e.href}
                className="group flex h-full flex-col items-start gap-3 rounded-2xl bg-[#133A2A] p-4 text-[#FAF6EF] transition duration-300 hover:-translate-y-1 hover:bg-[#1B4D38] hover:shadow-lg sm:flex-row sm:items-center md:p-5"
              >
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FAF6EF]/10 text-xl">
                  {e.icon}
                </span>
                <span className="min-w-0">
                  <span className="block font-bold">
                    {e.title} <span aria-hidden className="inline-block text-[#F59E0B] transition-transform group-hover:translate-x-1">→</span>
                  </span>
                  <span className="block text-sm text-[#FAF6EF]/75">{e.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <AffiliateDisclosure
        hasAffiliate={hasAffiliate}
        hasAmazon={hasAmazon}
        text={settings?.affiliateDisclosure}
        amazonText={settings?.amazonDisclosure}
      />

      <div id="guide-inhalt" className="mt-20 scroll-mt-24 space-y-16 md:mt-28 md:space-y-24">
        {groups.map((g) => (
          // Eine reine Zwischenüberschrift rückt näher an die folgenden Karten
          <section key={g.sections[0].key} className={g.kind === 'title' ? '!mb-0 [&+section]:!mt-8' : undefined}>
            <Group group={g} />
          </section>
        ))}
      </div>
    </article>
  )
}
