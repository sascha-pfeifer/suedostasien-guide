import Link from 'next/link'
import { DEFAULT_AMAZON_DISCLOSURE } from '@/lib/disclosure-texts'
import type { Settings } from '@/lib/types'

const COLUMNS = [
  {
    title: 'Reiseziele',
    links: [
      { href: '/thailand-fur-einsteiger/', label: 'Thailand' },
      { href: '/philippinen-fuer-anfaenger/', label: 'Philippinen' },
      { href: '/thailand-oder-philippinen/', label: 'Thailand oder Philippinen?' },
      { href: '/welche-inseln-auf-den-philippinen-eignen-sich-fuer-einsteiger/', label: 'Inseln für Einsteiger' },
    ],
  },
  {
    title: 'Reise planen',
    links: [
      { href: '/reisetipps-suedostasien/', label: 'Reisetipps' },
      { href: '/beste-reisezeit-suedostasien/', label: 'Beste Reisezeit' },
      { href: '/reise-kosten-suedostasien-einsteiger/', label: 'Reisekosten' },
      { href: '/suedostasien-packliste-fuer-einsteiger/', label: 'Packliste' },
      { href: '/sim-karte-internet-thailand-philippinen/', label: 'SIM-Karte & Internet' },
    ],
  },
  {
    title: 'Entdecken',
    links: [
      { href: '/blog/', label: 'Blog' },
      { href: '/remote-work-suedostasien/', label: 'Remote Work' },
      { href: '/ueber-mich/', label: 'Über mich' },
      { href: '/kontakt/', label: 'Kontakt' },
    ],
  },
]

const LEGAL = [
  { href: '/impressum/', label: 'Impressum' },
  { href: '/privacy-policy/', label: 'Datenschutz' },
  { href: '/cookie-richtlinie-eu/', label: 'Cookie-Richtlinie (EU)' },
]

export function SiteFooter({ settings }: { settings: Settings | null }) {
  const siteTitle = settings?.siteTitle || 'Südostasien für Einsteiger'
  return (
    <footer className="mt-24 bg-[#133A2A] text-[#FAF6EF]">
      <div aria-hidden className="h-1.5 bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#D97706]" />
      <div className="mx-auto max-w-7xl px-5 pt-14 pb-8 md:px-8 md:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr] lg:gap-16">
          <div>
            <Link href="/" className="inline-flex items-center gap-3 text-xl font-extrabold tracking-tight">
              <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FAF6EF] text-xl">
                🌴
              </span>
              {siteTitle}
            </Link>
            <p className="mt-5 max-w-sm leading-relaxed text-[#FAF6EF]/80">
              Thailand, Philippinen und Remote Work – verständlich erklärt für deine erste Reise nach Südostasien.
            </p>
            <Link
              href="/blog/"
              className="mt-7 inline-flex rounded-full bg-[#D97706] px-6 py-3 text-sm font-semibold text-[#1C1917] transition hover:-translate-y-0.5 hover:bg-[#F59E0B]"
            >
              Weiterstöbern im Blog →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-xs font-bold tracking-[0.18em] text-[#F59E0B] uppercase">{col.title}</h2>
                <ul className="mt-4 space-y-1 text-sm">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="inline-block py-1.5 text-[#FAF6EF]/85 underline-offset-4 transition-colors hover:text-[#FAF6EF] hover:underline hover:decoration-[#D97706]"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <p className="mt-14 rounded-2xl border border-[#FAF6EF]/15 bg-[#FAF6EF]/5 p-5 text-sm leading-relaxed text-[#FAF6EF]/80">
          Mit * gekennzeichnete Links sind Affiliate-Links (Werbung).{' '}
          {settings?.amazonDisclosure || DEFAULT_AMAZON_DISCLOSURE}
        </p>

        <div className="mt-8 flex flex-col-reverse gap-4 border-t border-[#FAF6EF]/15 pt-6 text-sm text-[#FAF6EF]/75 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {siteTitle}</p>
          <nav aria-label="Rechtliches">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {LEGAL.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition-colors hover:text-[#F59E0B]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  )
}
