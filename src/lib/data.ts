import { cache } from 'react'
import { sanityFetch } from '@/sanity/client'
import {
  allSlugsQuery,
  categoryQuery,
  categorySlugsQuery,
  contentBySlugQuery,
  homePageQuery,
  postListQuery,
  settingsQuery,
} from '@/sanity/queries'
import type { ContentDoc, PostListItem, Settings } from './types'

export const getSettings = cache(() =>
  sanityFetch<Settings | null>({ query: settingsQuery, tags: ['siteSettings'], fallback: null }),
)

export const getHomePage = cache(() =>
  sanityFetch<ContentDoc | null>({ query: homePageQuery, tags: ['page', 'siteSettings'], fallback: null }),
)

export const getContentBySlug = cache((slug: string) =>
  sanityFetch<ContentDoc | null>({
    query: contentBySlugQuery,
    params: { slug },
    tags: ['post', 'page', 'legalPage', 'affiliateLink', 'affiliatePartner'],
    fallback: null,
  }),
)

export const getAllSlugs = cache(() =>
  sanityFetch<{ _type: string; slug: string; _updatedAt: string; noindex?: boolean }[]>({
    query: allSlugsQuery,
    tags: ['post', 'page', 'legalPage'],
    fallback: [],
  }),
)

export const getPostList = cache(() =>
  sanityFetch<PostListItem[]>({ query: postListQuery, tags: ['post'], fallback: [] }),
)

export const getCategory = cache((slug: string) =>
  sanityFetch<{ _id: string; title: string; description?: string; seo?: ContentDoc['seo']; posts: PostListItem[] } | null>({
    query: categoryQuery,
    params: { slug },
    tags: ['category', 'post'],
    fallback: null,
  }),
)

export const getCategorySlugs = cache(() =>
  sanityFetch<{ slug: string; _updatedAt: string }[]>({ query: categorySlugsQuery, tags: ['category'], fallback: [] }),
)
