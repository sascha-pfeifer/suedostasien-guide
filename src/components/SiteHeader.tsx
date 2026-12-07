import Link from 'next/link'
import { pathFor } from '@/lib/paths'
import type { Settings } from '@/lib/types'
import { ScrollProgressBar } from './ScrollReveal'

const NAV_FIXES: Record<string, string> = {
  '/thailand/': '/thailand-fur-einsteiger/',
  '/philippinen/': '/philippinen-fuer-anfaenger/',
  '/category/philippinen/': '/philippinen-fuer-anfaenger/',
  '/reisetipps/': '/reisetipps-suedostasien/',
}

const FALLBACK_NAV = [
  { label: 'Thailand', href: '/thailand-fur-einsteiger/' },
  { label: 'Philippinen', href: '/philippinen-fuer-anfaenger/' },
  { label: 'Reisetipps', href: '/reisetipps-suedostasien/' },
  { label: 'Remote Work', href: '/remote-work-suedostasien/' },
  { label: 'Blog', href: '/blog/' },
]

export function SiteHeader({ settings }: { settings: Settings | null }) {
  const rawNav = settings?.mainNav?.length
    ? settings.mainNav.map((n) => ({ label: n.label, href: n.path || pathFor(n.target) }))
    : FALLBACK_NAV

  const nav = rawNav.map((item) => ({
    label: item.label,
    href: NAV_FIXES[item.href] || item.href,
  }))

  return (
    <>
      <ScrollProgressBar />
      <header className="sticky top-0 z-40 border-b border-[#E6DAC6]/90 bg-[#FAF6EF]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3 md:px-8 md:py-4">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#133A2A] transition hover:text-[#1B4D38] md:text-xl"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#133A2A] shadow-sm transition-transform duration-300 group-hover:scale-105">
              {/* Eigenes SVG statt Emoji, damit die Palme die Markenfarben trägt */}
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7" fill="none" strokeLinecap="round">
                <path d="M12.5 9.5c1 3.5.8 7.5-.8 12" stroke="#D97706" strokeWidth="2.4" />
                <path
                  d="M12.5 8.5C10 5 5.5 5 2.5 8.5c3.5-1 7-.8 10 0Zm0 0C15 5 19.5 5 21.5 9c-3-1.500-6-1.300-9-.5Zm0 0C11.500 4.500 8.500 2 5 2.500c3 1.300 5.500 3.300 7.500 6Zm0 0c.5-4 3.500-6.500 7-6-3 1.300-5 3.300-7 6Zm0 0c-4 0-6.500 2.500-7 6 2-3 4-5 7-6Zm0 0c3.500 0 6 2.500 6.500 6-2-3-4-5-6.500-6Z"
                  fill="#FAF6EF"
                  stroke="#FAF6EF"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>{settings?.siteTitle || 'Südostasien für Einsteiger'}</span>
          </Link>

          <nav aria-label="Hauptnavigation" className="-mx-5 max-w-[calc(100%+2.5rem)] overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:max-w-full md:px-0">
            <ul className="flex w-max items-center gap-1 py-1 whitespace-nowrap md:w-auto md:flex-wrap text-sm font-medium text-stone-700 md:gap-2">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    className="block rounded-full px-3 py-2 md:px-3.5 transition-all duration-200 hover:bg-[#133A2A] hover:text-[#FAF6EF]"
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
    </>
  )
}