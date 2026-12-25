import { getCatalog } from '@/lib/content'
import { isOwnPhoto } from '@/lib/images'
import { blogPath, productPath } from '@/lib/paths'
import { SITE_URL } from '@/lib/site'

export const revalidate = 3600

export default async function sitemap() {
  const catalog = await getCatalog()
  const pages = ['', '/bridal', '/women', '/men', '/celebrity', '/about', '/contact'].map((path) => ({ url: `${SITE_URL}${path}` }))
  if (!catalog) return pages

  const entry = (path) => (item) => {
    const changed = item.updatedAt || item.createdAt
    // Lists our own photos for Google Images. Next.js does not escape them for XML itself.
    const images = [...(item.images || []), item.cover].filter(isOwnPhoto)
      .map((src) => new URL(src, SITE_URL).href.replace(/&/g, '&amp;').replace(/</g, '&lt;'))
    return {
      url: `${SITE_URL}${path(item)}`,
      ...(changed ? { lastModified: new Date(changed) } : {}),
      ...(images.length ? { images } : {})
    }
  }
  return [
    ...pages,
    ...(catalog.blogs.length ? [{ url: `${SITE_URL}/journal` }] : []),
    ...catalog.products.map(entry(productPath)),
    ...catalog.blogs.map(entry(blogPath)),
  ]
}
