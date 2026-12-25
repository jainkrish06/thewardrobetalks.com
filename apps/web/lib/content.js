import { cache } from 'react'
import { ObjectId } from 'mongodb'
import { getDb } from './mongo'
import { readLocal } from './local-store'
import { isCleanSlug, slugify } from './paths'
import { DEFAULT_SETTINGS, SHARED_API } from './site'

// Some records were saved with a blank id. Their MongoDB _id stands in for it, so
// every record can always be opened, edited and deleted.
export function publicDoc({ _id, ...doc }) {
  return { ...doc, id: doc.id || String(_id ?? '') }
}

// The only parts of a record that visitors may receive. Anything else saved with it, such as
// a price the site does not show, never leaves the server.
const PUBLIC_FIELDS = {
  products: ['slug', 'title', 'description', 'category', 'subcategory', 'fabric', 'occasion', 'designerNotes', 'images', 'featured', 'displayOrder', 'seoTitle', 'seoDescription', 'createdAt', 'updatedAt'],
  heroSlides: ['kicker', 'title', 'subtitle', 'image', 'ctaLabel', 'ctaTarget', 'order'],
  gallery: ['image', 'caption', 'alt', 'link', 'order'],
  blogs: ['slug', 'title', 'excerpt', 'content', 'cover', 'seoTitle', 'seoDescription', 'createdAt', 'updatedAt'],
  settings: Object.keys(DEFAULT_SETTINGS)
}

export function visitorDoc(collection, row) {
  const doc = publicDoc(row)
  const out = { id: doc.id }
  for (const field of PUBLIC_FIELDS[collection]) if (doc[field] !== undefined) out[field] = doc[field]
  return out
}

const forVisitors = (collection, rows) => rows.map((row) => visitorDoc(collection, row))

export function matchId(id) {
  return /^[a-f0-9]{24}$/.test(id) ? { $or: [{ id }, { _id: new ObjectId(id) }] } : { id }
}

const byOrder = (a, b) => (a.order || 0) - (b.order || 0) || new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
const byNewest = (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)

// Older gallery items hold the whole picture as base64 text. Lists give the address
// of the picture instead, and leave the megabytes of text in the database.
export async function listPublicGallery(db) {
  if (!db) {
    return readLocal('gallery').filter((g) => g.published !== false).sort(byOrder)
      .map((g) => galleryItem({ ...g, inline: String(g.image || '').startsWith('data:') }))
  }
  const rows = await db.collection('gallery').aggregate([
    { $match: { published: { $ne: false } } },
    { $set: { inline: { $eq: [{ $substrBytes: [{ $ifNull: ['$image', ''] }, 0, 5] }, 'data:'] } } },
    { $set: { image: { $cond: ['$inline', '', '$image'] } } },
    { $sort: { order: 1, createdAt: 1 } }
  ]).toArray()
  return rows.map(galleryItem)
}

function galleryItem({ inline, ...row }) {
  const item = publicDoc(row)
  if (inline) {
    const version = new Date(item.updatedAt || item.createdAt || 0).getTime() || 0
    item.image = `/api/media/gallery/${encodeURIComponent(item.id)}?v=${version}`
  }
  return visitorDoc('gallery', item)
}

// Older items were saved without a usable web address, so one is made from the title.
// Goes oldest first, so that adding an item never changes the address of another.
function addMissingSlugs(newestFirst) {
  const taken = new Set(newestFirst.map((item) => item.slug).filter(isCleanSlug))
  for (const item of [...newestFirst].reverse()) {
    if (isCleanSlug(item.slug)) continue
    const base = slugify(item.slug || item.title)
    let slug = base
    for (let n = 1; taken.has(slug); n++) slug = `${base}-${n}`
    taken.add(slug)
    item.slug = slug
  }
  return newestFirst
}

async function fromApi(path) {
  const res = await fetch(`${SHARED_API}/api/${path}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(10000) })
  const body = await res.json()
  if (!res.ok || !body.success) throw new Error(`The API answered ${res.status} for ${path}.`)
  return body.data
}

// The API gives at most 100 items at a time.
async function allFromApi(path, max) {
  const items = []
  for (let page = 1, pages = 1; page <= pages && items.length < max; page++) {
    const data = await fromApi(`${path}?limit=100&page=${page}`)
    items.push(...data.items)
    pages = data.pages
  }
  return items
}

async function loadFromApi() {
  const [products, hero, blogs, settings, gallery] = await Promise.all([
    allFromApi('products', 500), fromApi('hero'), allFromApi('blogs', 200), fromApi('settings'), fromApi('gallery')
  ])
  return {
    products: addMissingSlugs(forVisitors('products', products)),
    hero: forVisitors('heroSlides', hero),
    blogs: addMissingSlugs(forVisitors('blogs', blogs)),
    gallery: forVisitors('gallery', gallery),
    settings: settings.id ? visitorDoc('settings', settings) : DEFAULT_SETTINGS
  }
}

async function loadCatalog() {
  if (SHARED_API) return loadFromApi()

  const db = await getDb()
  if (!db && process.env.NODE_ENV === 'production') throw new Error('MONGO_URL is not set.')

  let products, hero, blogs, settings, gallery
  if (db) {
    [products, hero, blogs, settings, gallery] = await Promise.all([
      db.collection('products').find({ published: { $ne: false } }).sort({ createdAt: -1 }).limit(500).toArray(),
      db.collection('heroSlides').find({ active: { $ne: false } }).sort({ order: 1, createdAt: 1 }).toArray(),
      db.collection('blogs').find({ status: 'published' }).sort({ createdAt: -1 }).limit(200).toArray(),
      db.collection('settings').findOne({ id: 'main' }),
      listPublicGallery(db)
    ])
  } else {
    products = readLocal('products').filter((p) => p.published !== false).sort(byNewest)
    hero = readLocal('heroSlides').filter((h) => h.active !== false).sort(byOrder)
    blogs = readLocal('blogs').filter((b) => b.status === 'published').sort(byNewest)
    settings = readLocal('settings').find((s) => s.id === 'main')
    gallery = await listPublicGallery(null)
  }

  // Pages hand this to the browser, so it has to be plain JSON.
  return JSON.parse(JSON.stringify({
    products: addMissingSlugs(forVisitors('products', products)),
    hero: forVisitors('heroSlides', hero),
    blogs: addMissingSlugs(forVisitors('blogs', blogs)),
    gallery,
    settings: settings ? visitorDoc('settings', settings) : DEFAULT_SETTINGS
  }))
}

// Pages are built ahead of time and refreshed in the background. If a refresh fails
// the error is passed on, and visitors keep getting the last good page. During a
// build there is no last good page, so null tells the page to load in the browser.
export const getCatalog = cache(async () => {
  try {
    return await loadCatalog()
  } catch (err) {
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw err
    console.warn('Content not reachable during the build; pages will load their content in the browser.', err.message)
    return null
  }
})

export const findItem = (items, idOrSlug) => items.find((i) => i.id === idOrSlug || (i.slug && i.slug === idOrSlug))

const CARD_FIELDS = ['id', 'slug', 'title', 'category', 'subcategory', 'fabric', 'featured', 'displayOrder', 'createdAt']
export function productCard(product) {
  const card = { images: (product.images || []).slice(0, 1) }
  for (const field of CARD_FIELDS) if (product[field] !== undefined) card[field] = product[field]
  return card
}
