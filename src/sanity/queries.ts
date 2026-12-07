import { defineQuery } from 'next-sanity'

/** Löst Affiliate-Referenzen im Portable Text auf (Fließtext + Affiliate-Block). */
const affiliateLinkFields = /* groq */ `
  _id, label, url, status, useDeeplinkTemplate,
  partner->{ name, partnerId, deeplinkTemplate, isAmazon }
`

const bodyProjection = /* groq */ `
  body[]{
    ...,
    _type == "block" => {
      ...,
      markDefs[]{
        ...,
        _type == "internalLink" => { ..., "target": reference->{ _type, "slug": slug.current } },
        _type == "affiliateLinkMark" => { ..., "link": link->{ ${affiliateLinkFields} } }
      }
    },
    _type == "affiliateBox" => { ..., "links": links[]->{ ${affiliateLinkFields} } },
    _type in ["infoBox"] => {
      ...,
      body[]{ ..., markDefs[]{
        ...,
        _type == "internalLink" => { ..., "target": reference->{ _type, "slug": slug.current } },
        _type == "affiliateLinkMark" => { ..., "link": link->{ ${affiliateLinkFields} } }
      } }
    },
    _type == "faq" => {
      ...,
      items[]{ ..., answer[]{ ..., markDefs[]{
        ...,
        _type == "internalLink" => { ..., "target": reference->{ _type, "slug": slug.current } },
        _type == "affiliateLinkMark" => { ..., "link": link->{ ${affiliateLinkFields} } }
      } } }
    }
  }
`

export const settingsQuery = defineQuery(`*[_id == "siteSettings"][0]{
  siteTitle, siteDescription, affiliateDisclosure, amazonDisclosure, legalAffiliateSection,
  "homePageId": homePage._ref,
  mainNav[]{ label, path, "target": target->{ _type, "slug": slug.current } }
}`)

export const homePageQuery = defineQuery(`*[_id == *[_id == "siteSettings"][0].homePage._ref][0]{
  _id, _type, title, intro, mainImage, seo, ${bodyProjection}
}`)

/** Beitrag, Seite oder Rechtsseite unter /{slug}/ (flacher Namensraum). */
export const contentBySlugQuery = defineQuery(`*[
  _type in ["post", "page", "legalPage"] && slug.current == $slug
  && _id != *[_id == "siteSettings"][0].homePage._ref
][0]{
  _id, _type, title, excerpt, intro, publishedAt, updatedAt, mainImage, seo, legalType, impressum,
  includeAffiliateSection, lastReviewed,
  categories[]->{ title, "slug": slug.current },
  ${bodyProjection}
}`)

export const allSlugsQuery = defineQuery(`*[
  _type in ["post", "page", "legalPage"] && defined(slug.current)
  && _id != *[_id == "siteSettings"][0].homePage._ref
]{ _type, "slug": slug.current, _updatedAt, "noindex": seo.noindex }`)

export const postListQuery = defineQuery(`*[_type == "post" && defined(slug.current)] | order(publishedAt desc){
  _id, title, excerpt, publishedAt, mainImage, "slug": slug.current
}`)

export const categoryQuery = defineQuery(`*[_type == "category" && slug.current == $slug][0]{
  _id, title, description, seo,
  "posts": *[_type == "post" && references(^._id)] | order(publishedAt desc){
    _id, title, excerpt, publishedAt, mainImage, "slug": slug.current
  }
}`)

export const categorySlugsQuery = defineQuery(`*[_type == "category" && defined(slug.current)]{ "slug": slug.current, _updatedAt }`)
