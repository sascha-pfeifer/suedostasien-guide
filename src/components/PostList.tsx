import Image from 'next/image'
import Link from 'next/link'
import { ScrollReveal } from './ScrollReveal'
import type { PostListItem } from '@/lib/types'
import { urlForImage } from '@/sanity/image'

const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeZone: 'Europe/Berlin' })

export function PostList({ posts }: { posts: PostListItem[] }) {
  if (!posts.length) {
    return (
      <div className="rounded-3xl border border-[#E6DAC6] bg-[#F3ECE0]/70 p-8 text-center text-stone-600">
        Noch keine Beiträge.
      </div>
    )
  }

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p, idx) => (
        <li key={p._id} className="h-full">
          <ScrollReveal delay={Math.min(idx * 0.06, 0.24)} className="h-full">
            <Link
              href={`/${p.slug}/`}
              className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#E6DAC6] bg-[#F3ECE0]/75 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#D97706] hover:bg-[#F3ECE0] hover:shadow-md"
            >
              {Boolean(p.mainImage?.asset) && (
                <div className="relative aspect-[3/2] overflow-hidden">
                  <Image
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    src={urlForImage(p.mainImage as any).width(900).url()}
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 395px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
              )}

              <div className="flex-1 px-6 pt-5">
                {p.publishedAt && (
                  <p className="inline-block rounded-full bg-[#133A2A]/10 px-3 py-1 text-xs font-semibold text-[#133A2A]">
                    {dateFmt.format(new Date(p.publishedAt))}
                  </p>
                )}

                <h2 className="mt-3.5 text-xl font-bold leading-snug text-[#133A2A] transition-colors duration-200 group-hover:text-[#B45309]">
                  {p.title}
                </h2>

                {p.excerpt && (
                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-stone-700">
                    {p.excerpt}
                  </p>
                )}
              </div>

              <div className="mx-6 mt-5 mb-5 flex items-center justify-between border-t border-[#E6DAC6] pt-4 text-xs font-semibold text-[#133A2A]">
                <span>Guide lesen</span>
                <span className="text-[#D97706] transition-transform duration-200 group-hover:translate-x-1">
                  →
                </span>
              </div>
            </Link>
          </ScrollReveal>
        </li>
      ))}
    </ul>
  )
}