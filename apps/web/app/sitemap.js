import { getCatalog } from '@/lib/content'
import { blogPath, productPath } from '@/lib/paths'
import { SITE_URL } from '@/lib/site'

export const revalidate = 3600

export default async function sitemap() {
  const catalog = await getCatalog()
  const pages = ['', '/bridal', '/women', '/men', '/celebrity', '/about', '/contact'].map((path) => ({ url: `${SITE_URL}${path}` }))
  if (!catalog) return pages

  const entry = (path) => (item) => {
    const changed = item.updatedAt || item.createdAt
    return { url: `${SITE_URL}${path(item)}`, ...(changed ? { lastModified: new Date(changed) } : {}) }
  }
  return [
    ...pages,
    ...(catalog.blogs.length ? [{ url: `${SITE_URL}/journal` }] : []),
    ...catalog.products.map(entry(productPath)),
    ...catalog.blogs.map(entry(blogPath)),
  ]
}
