import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ContentView } from '@/components/ContentView'
import { LegalView } from '@/components/LegalView'
import { getBlockedSlugs } from '@/config/url-policy'
import { getAllSlugs, getContentBySlug, getSettings } from '@/lib/data'
import { buildMetadata } from '@/lib/metadata'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = true

export async function generateStaticParams() {
  const blocked = getBlockedSlugs()
  const slugs = await getAllSlugs()
  return slugs.filter((s) => !blocked.has(s.slug)).map((s) => ({ slug: s.slug }))
}

async function load(slug: string) {
  if (getBlockedSlugs().has(slug)) return null
  return getContentBySlug(slug)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const [doc, settings] = await Promise.all([load(slug), getSettings()])
  if (!doc) return {}
  return buildMetadata({
    path: `/${slug}/`,
    title: doc.title,
    description: doc.excerpt || doc.intro,
    seo: doc.seo,
    siteTitle: settings?.siteTitle,
  })
}

export default async function SlugPage({ params }: Props) {
  const { slug } = await params
  const [doc, settings] = await Promise.all([load(slug), getSettings()])
  if (!doc) notFound()
  return doc._type === 'legalPage' ? <LegalView doc={doc} settings={settings} /> : <ContentView doc={doc} settings={settings} />
}
