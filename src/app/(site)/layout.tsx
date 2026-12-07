import type { ReactNode } from 'react'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { getSettings } from '@/lib/data'

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings()
  return (
    <>
      <SiteHeader settings={settings} />
      <main id="inhalt">{children}</main>
      <SiteFooter settings={settings} />
    </>
  )
}
