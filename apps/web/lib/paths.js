const VIEW_PATHS = {
  home: '/',
  women: '/women',
  collection: '/women',
  bridal: '/bridal',
  men: '/men',
  celebrity: '/celebrity',
  about: '/about',
  contact: '/contact',
  blogs: '/journal',
  journal: '/journal'
}

export const slugify = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'unnamed'

export const isCleanSlug = (slug) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug || '')
const cleanSlug = (item) => (isCleanSlug(item?.slug) ? item.slug : item?.id)

export const productPath = (product) => `/product/${encodeURIComponent(cleanSlug(product))}`
export const blogPath = (blog) => `/journal/${encodeURIComponent(cleanSlug(blog))}`

// Hero buttons store a target typed in the admin: a page name ("women"), a path or a full link.
export function targetPath(target) {
  const value = (target || 'women').trim()
  if (/^https?:\/\//i.test(value) || /^\/(?!\/)/.test(value)) return value
  return VIEW_PATHS[value.toLowerCase()] || '/'
}

// Products follow the admin's "Display Order" (999 when not set), then newest first.
export const byDisplayOrder = (a, b) =>
  (a.displayOrder ?? 999) - (b.displayOrder ?? 999) || new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
