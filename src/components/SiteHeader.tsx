'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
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
  const [open, setOpen] = useState(false)

  // Escape schließt das mobile Menü
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const rawNav = settings?.mainNav?.length
    ? settings.mainNav.map((n) => ({ label: n.label, href: n.path || pathFor(n.target) }))
    : FALLBACK_NAV

  const nav = rawNav.map((item) => ({
    label: item.label,
    href: NAV_FIXES[item.href] || item.href,
  }))

  // „Über mich“ steht immer am Ende – außer Sanity liefert den Punkt bereits
  if (!nav.some((n) => n.href.startsWith('/ueber-mich'))) {
    nav.push({ label: 'Über mich', href: '/ueber-mich/' })
  }

  return (
    <>
      <ScrollProgressBar />
      <header className="sticky top-0 z-40 border-b border-[#E6DAC6]/90 bg-[#FAF6EF]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 md:px-8 md:py-4 md:max-lg:gap-3 md:max-lg:px-5">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="group flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#133A2A] transition hover:text-[#1B4D38] md:text-xl md:max-lg:text-base md:max-lg:leading-tight"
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

          {/* Desktop: horizontale Navigation */}
          <nav aria-label="Hauptnavigation" className="hidden md:block">
            <ul className="flex items-center gap-2 text-sm font-medium whitespace-nowrap text-stone-700 md:max-lg:gap-0">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    className="block rounded-full px-3.5 py-2 md:max-lg:px-2 transition-all duration-200 hover:bg-[#133A2A] hover:text-[#FAF6EF]"
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Mobil: Hamburger-Button */}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Menü schließen' : 'Menü öffnen'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#133A2A]/20 bg-[#FAF6EF] text-[#133A2A] transition-colors hover:border-[#D97706] md:hidden"
          >
            <span className="relative block h-3.5 w-5" aria-hidden="true">
              <span className={`absolute left-0 h-0.5 w-full rounded-full bg-current transition-all duration-300 ${open ? 'top-1.5 rotate-45 bg-[#D97706]' : 'top-0'}`} />
              <span className={`absolute top-1.5 left-0 h-0.5 w-full rounded-full bg-current transition-opacity duration-200 ${open ? 'opacity-0' : ''}`} />
              <span className={`absolute left-0 h-0.5 w-full rounded-full bg-current transition-all duration-300 ${open ? 'top-1.5 -rotate-45 bg-[#D97706]' : 'top-3'}`} />
            </span>
          </button>
        </div>

        {/* Mobil: Menü-Panel unter dem Header */}
        {open && (
          <nav
            id="mobile-menu"
            aria-label="Hauptnavigation mobil"
            className="absolute inset-x-0 top-full border-b border-[#E6DAC6] bg-[#FAF6EF] shadow-xl shadow-[#133A2A]/10 md:hidden"
          >
            <ul className="mx-auto max-w-7xl space-y-1 px-5 py-4">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-semibold text-[#133A2A] transition-colors hover:bg-[#133A2A] hover:text-[#FAF6EF]"
                  >
                    {n.label}
                    <span aria-hidden="true" className="text-[#D97706]">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
    </>
  )
}