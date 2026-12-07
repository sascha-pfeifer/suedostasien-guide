import type { Metadata } from 'next'
import { HomeView } from '@/components/HomeView'
import { getHomePage, getSettings } from '@/lib/data'
import { buildMetadata } from '@/lib/metadata'

export async function generateMetadata(): Promise<Metadata> {
  const [home, settings] = await Promise.all([getHomePage(), getSettings()])
  return buildMetadata({
    path: '/',
    title: undefined,
    description: settings?.siteDescription,
    seo: home?.seo,
    siteTitle: settings?.siteTitle,
  })
}

export default async function HomePage() {
  const [home, settings] = await Promise.all([getHomePage(), getSettings()])
  if (!home) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-3xl font-bold">Südostasien für Einsteiger</h1>
        <p className="mt-4 text-stone-600">
          Startseite noch nicht verknüpft: In Sanity unter „Einstellungen → Startseite“ die Seite auswählen.
        </p>
      </div>
    )
  }
  return <HomeView doc={home} settings={settings} />
}
