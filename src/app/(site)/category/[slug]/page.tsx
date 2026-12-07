import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PostList } from '@/components/PostList'
import { getCategory, getCategorySlugs, getSettings } from '@/lib/data'
import { buildMetadata } from '@/lib/metadata'

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getCategorySlugs()).map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const [cat, settings] = await Promise.all([getCategory(slug), getSettings()])
  if (!cat) return {}
  return buildMetadata({
    path: `/category/${slug}/`,
    title: cat.title,
    description: cat.description,
    seo: cat.seo,
    siteTitle: settings?.siteTitle,
  })
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params
  const cat = await getCategory(slug)
  if (!cat) notFound()
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">
      <span aria-hidden className="mb-4 block h-1 w-12 rounded-full bg-[#D97706]" />
      <h1 className="text-4xl font-extrabold tracking-tight text-[#133A2A] md:text-5xl">{cat.title}</h1>
      {cat.description && <p className="mt-4 max-w-3xl text-lg leading-relaxed text-stone-700">{cat.description}</p>}
      <div className="mt-10">
        <PostList posts={cat.posts ?? []} />
      </div>
    </div>
  )
}
