import type { Metadata } from 'next'
import { PostList } from '@/components/PostList'
import { getPostList, getSettings } from '@/lib/data'
import { buildMetadata } from '@/lib/metadata'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings()
  return buildMetadata({ path: '/blog/', title: 'Blog', siteTitle: settings?.siteTitle })
}

export default async function BlogPage() {
  const posts = await getPostList()
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">
      <span aria-hidden className="mb-4 block h-1 w-12 rounded-full bg-[#D97706]" />
      <h1 className="mb-10 text-4xl font-extrabold tracking-tight text-[#133A2A] md:text-5xl">Blog</h1>
      <PostList posts={posts} />
    </div>
  )
}
