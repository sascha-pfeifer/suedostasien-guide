import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { siteUrl } from '@/lib/paths'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Südostasien für Einsteiger',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body className="min-h-screen bg-[#FAF6EF] font-sans text-stone-800 antialiased">{children}</body>
    </html>
  )
}
