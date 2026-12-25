import { randomUUID } from 'crypto'
import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { v2 as cloudinary } from 'cloudinary'
import { getDb } from '@/lib/mongo'
import { readBackupFile, readLocal, writeLocal } from '@/lib/local-store'
import { listPublicGallery, matchId, publicDoc, visitorDoc } from '@/lib/content'
import { slugify } from '@/lib/paths'
import { DEFAULT_SETTINGS, SHARED_API } from '@/lib/site'
import { emailReady, sendInquiryEmail } from '@/lib/inquiry-email'
import { refreshWebsite, refreshPages } from '@/lib/refresh'
import { ApiError, applyCors, clearAttempts, clientIp, requireAdmin, signSession, tooManyAttempts } from '@/lib/api-security'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
})

const ALL_ROLES = ['SUPER_ADMIN', 'CONTENT_MANAGER', 'INQUIRY_MANAGER']
const CONTENT_ROLES = ['SUPER_ADMIN', 'CONTENT_MANAGER']
const INQUIRY_ROLES = ['SUPER_ADMIN', 'INQUIRY_MANAGER']
const INQUIRY_STATUSES = ['NEW', 'CONTACTED', 'IN_PROGRESS', 'CLOSED']
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif', 'image/avif']
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8
const LOGIN_WINDOW = 15 * 60
const INQUIRY_WINDOW = 10 * 60

// The only fields an admin form may write to each collection.
const FIELDS = {
  products: ['title', 'slug', 'description', 'category', 'subcategory', 'fabric', 'occasion', 'designerNotes', 'images', 'featured', 'published', 'displayOrder', 'seoTitle', 'seoDescription'],
  heroSlides: ['kicker', 'title', 'subtitle', 'image', 'ctaLabel', 'ctaTarget', 'order', 'active'],
  gallery: ['image', 'caption', 'alt', 'link', 'order', 'published'],
  blogs: ['title', 'slug', 'excerpt', 'content', 'cover', 'status', 'seoTitle', 'seoDescription'],
  settings: Object.keys(DEFAULT_SETTINGS)
}

/* ------------------------------ Helpers ------------------------------ */

function sendSuccess(data, status = 200) {
  const res = NextResponse.json({ success: true, data }, { status })
  res.headers.set('Cache-Control', 'no-store')
  return res
}

function sendError(code, message, status = 400) {
  const res = NextResponse.json({ success: false, error: { code, message } }, { status })
  res.headers.set('Cache-Control', 'no-store')
  return res
}

const invalid = (message) => new ApiError(400, 'VALIDATION_ERROR', message)
const notFound = (what) => new ApiError(404, 'NOT_FOUND', `${what} not found.`)
const noRoute = () => sendError('NOT_FOUND', 'Route not found.', 404)

async function readJson(request) {
  let body = null
  try { body = await request.json() } catch {}
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalid('The request could not be read.')
  return body
}

function pick(body, fields) {
  const out = {}
  for (const field of fields) if (body[field] !== undefined) out[field] = body[field]
  return out
}

function readPaging(request, defaultLimit) {
  const params = new URL(request.url).searchParams
  const number = (name, fallback) => {
    const value = parseInt(params.get(name), 10)
    return value > 0 ? value : fallback
  }
  const page = Math.min(number('page', 1), 10000)
  const limit = Math.min(number('limit', defaultLimit), 100)
  return { params, page, limit, skip: (page - 1) * limit }
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const contains = (text) => ({ $regex: escapeRegex(text.slice(0, 200)), $options: 'i' })
const newestFirst = (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
const byOrder = (a, b) => (a.order || 0) - (b.order || 0)

// One page of a collection, newest first. `query` is for MongoDB and `filter` for local files.
async function listPage(db, collection, paging, query, filter, shape = publicDoc) {
  const { page, limit, skip } = paging
  let items, total
  if (db) {
    [total, items] = await Promise.all([
      db.collection(collection).countDocuments(query),
      db.collection(collection).find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray()
    ])
  } else {
    const rows = readLocal(collection).filter(filter).sort(newestFirst)
    total = rows.length
    items = rows.slice(skip, skip + limit)
  }
  return { items: items.map((row) => shape(row)), total, page, limit, pages: Math.ceil(total / limit) }
}

async function listOrdered(db, collection) {
  const rows = db
    ? await db.collection(collection).find({}).sort({ order: 1, createdAt: 1 }).toArray()
    : [...readLocal(collection)].sort(byOrder)
  return rows.map(publicDoc)
}

async function findById(db, collection, id) {
  return db
    ? db.collection(collection).findOne(matchId(id))
    : readLocal(collection).find((row) => row.id === id) || null
}

async function findByIdOrSlug(db, collection, value) {
  return db
    ? db.collection(collection).findOne({ $or: [matchId(value), { slug: value }] })
    : readLocal(collection).find((row) => row.id === value || row.slug === value) || null
}

async function insertRow(db, collection, doc) {
  if (db) await db.collection(collection).insertOne({ ...doc })
  else writeLocal(collection, [...readLocal(collection), doc])
  return doc
}

async function updateRow(db, collection, id, changes, label) {
  if (Object.keys(changes).length === 0) throw invalid('Nothing to update.')
  if (db) {
    const result = await db.collection(collection).updateOne(matchId(id), { $set: changes })
    if (result.matchedCount === 0) throw notFound(label)
    return
  }
  const rows = readLocal(collection)
  if (!rows.some((row) => row.id === id)) throw notFound(label)
  writeLocal(collection, rows.map((row) => (row.id === id ? { ...row, ...changes } : row)))
}

async function deleteRow(db, collection, id, label) {
  if (db) {
    const result = await db.collection(collection).deleteOne(matchId(id))
    if (result.deletedCount === 0) throw notFound(label)
    return
  }
  const rows = readLocal(collection)
  const left = rows.filter((row) => row.id !== id)
  if (left.length === rows.length) throw notFound(label)
  writeLocal(collection, left)
}

async function uniqueSlug(db, collection, text) {
  const base = slugify(text)
  for (let n = 0; ; n++) {
    const slug = n === 0 ? base : `${base}-${n}`
    const taken = db
      ? await db.collection(collection).findOne({ slug }, { projection: { _id: 1 } })
      : readLocal(collection).some((row) => row.slug === slug)
    if (!taken) return slug
  }
}

// Works out the slug to save when an item is edited.
async function editedSlug(db, collection, existing, changes) {
  if (changes.slug) {
    return changes.slug === existing.slug || slugify(changes.slug) === existing.slug
      ? existing.slug
      : uniqueSlug(db, collection, changes.slug)
  }
  const titleChanged = changes.title && changes.title !== existing.title
  return !existing.slug || titleChanged ? uniqueSlug(db, collection, changes.title || existing.title) : existing.slug
}

// A picture sent as base64 text is moved to Cloudinary so it never bloats the database.
async function storeImage(image) {
  if (typeof image !== 'string' || !image.startsWith('data:') || !process.env.CLOUDINARY_API_KEY) return image
  try {
    const result = await cloudinary.uploader.upload(image, { folder: 'wardrobe_talks', resource_type: 'image' })
    return result.secure_url
  } catch (err) {
    console.error('Could not move an inline image to Cloudinary:', err.message)
    return image
  }
}

function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream({ folder: 'wardrobe_talks', resource_type: 'image' }, (error, result) => {
      if (error) reject(error)
      else resolve(result)
    }).end(buffer)
  })
}

let setupDone = false

// First-time database setup. It runs at sign-in rather than on page views, because
// doing it for every new server instance made the first visitors wait.
async function ensureSetup(db) {
  if (setupDone) return
  setupDone = true

  const index = (collection, keys, options) => db.collection(collection).createIndex(keys, options)
  const results = await Promise.allSettled([
    index('products', { slug: 1 }, { unique: true, sparse: true }),
    index('products', { createdAt: -1 }),
    index('blogs', { slug: 1 }, { unique: true, sparse: true }),
    index('blogs', { status: 1, createdAt: -1 }),
    index('inquiries', { status: 1 }),
    index('inquiries', { createdAt: -1 }),
    index('admins', { email: 1 }, { unique: true }),
    index('rateLimits', { expiresAt: 1 }, { expireAfterSeconds: 0 })
  ])
  for (const r of results) if (r.status === 'rejected') console.warn('Database index not created:', r.reason.message)

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
  if (ADMIN_EMAIL && ADMIN_PASSWORD?.length >= MIN_PASSWORD && !(await db.collection('admins').findOne({}))) {
    await db.collection('admins').insertOne({
      id: randomUUID(),
      email: ADMIN_EMAIL.toLowerCase(),
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
      role: 'SUPER_ADMIN',
      name: 'Super Admin',
      createdAt: new Date()
    })
  }

  const backup = readBackupFile() || {}
  for (const collection of ['settings', 'products', 'blogs', 'gallery', 'heroSlides']) {
    if (!backup[collection]?.length || (await db.collection(collection).findOne({}))) continue
    await db.collection(collection).insertMany(backup[collection].map(({ _id, ...row }) => (
      collection === 'settings' ? row : { ...row, createdAt: row.createdAt ? new Date(row.createdAt) : new Date() }
    )))
  }
  if (!(await db.collection('settings').findOne({ id: 'main' }))) {
    await db.collection('settings').insertOne({ id: 'main', ...DEFAULT_SETTINGS })
  }
}

/* ------------------------------ Public routes ------------------------------ */

// Compared against when an account does not exist, so both cases take the same time.
const NO_ACCOUNT_HASH = bcrypt.hashSync(randomUUID(), 10)

async function login(request, db) {
  const { email, password } = await readJson(request)
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw invalid('Email and password are required.')
  }

  const attempts = `login:${clientIp(request)}`
  if (await tooManyAttempts(db, attempts, 10, LOGIN_WINDOW)) {
    return sendError('RATE_LIMITED', 'Too many sign-in attempts. Please wait 15 minutes and try again.', 429)
  }
  if (db) await ensureSetup(db)

  const address = email.trim().toLowerCase()
  const admin = db
    ? await db.collection('admins').findOne({ email: address })
    : readLocal('admins').find((a) => a.email === address)
  const matches = await bcrypt.compare(password, admin?.passwordHash || NO_ACCOUNT_HASH)
  if (!admin || !matches) return sendError('UNAUTHORIZED', 'Invalid email or password.', 401)

  await clearAttempts(db, attempts, LOGIN_WINDOW)
  const token = signSession(admin)
  const response = sendSuccess({ token, role: admin.role, name: admin.name })
  response.cookies.set('wt_session', token, {
    httpOnly: true, secure: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 7, path: '/'
  })
  return response
}

async function createInquiry(request, db) {
  const body = await readJson(request)
  const text = (field, max) => {
    const value = body[field] ?? ''
    if (typeof value !== 'string' || value.length > max) throw invalid(`Please check the ${field} field.`)
    return value.trim()
  }
  const inquiry = {
    id: randomUUID(),
    name: text('name', 120),
    email: text('email', 200),
    phone: text('phone', 40),
    message: text('message', 5000),
    productId: text('productId', 100),
    productTitle: text('productTitle', 200),
    status: 'NEW',
    createdAt: new Date()
  }
  if (!inquiry.name || !inquiry.email || !inquiry.message) throw invalid('Please fill in your name, email and message.')
  if (!EMAIL_PATTERN.test(inquiry.email)) throw invalid('Please enter a valid email address.')

  if (await tooManyAttempts(db, `inquiry:${clientIp(request)}`, 20, INQUIRY_WINDOW)) {
    return sendError('RATE_LIMITED', 'Too many enquiries were sent. Please try again in a few minutes.', 429)
  }
  await insertRow(db, 'inquiries', inquiry)
  // Waited for, because a serverless function can be stopped once it has replied.
  await sendInquiryEmail(inquiry)
  return sendSuccess({ ok: true, id: inquiry.id }, 201)
}

async function galleryImage(db, id) {
  const item = await findById(db, 'gallery', id)
  const match = /^data:([a-z]+\/[a-z0-9.+-]+);base64,(.+)$/s.exec(item?.image || '')
  if (!match || item.published === false || !IMAGE_TYPES.includes(match[1])) throw notFound('Image')
  return new NextResponse(Buffer.from(match[2], 'base64'), {
    headers: { 'Content-Type': match[1], 'Cache-Control': 'public, max-age=31536000, immutable' }
  })
}

async function publicRoute(request, db, method, [section, id, extra]) {
  if (section === 'auth' && id === 'login' && method === 'POST') return login(request, db)
  if (section === 'inquiries' && !id && method === 'POST') return createInquiry(request, db)
  if (method !== 'GET') return null
  if (section === 'media' && id === 'gallery' && extra) return galleryImage(db, extra)

  // The rest is data for our own pages, so an address typed into a browser shows nothing.
  if (request.headers.get('sec-fetch-mode') === 'navigate') return null

  if (section === 'settings' && !id) {
    const settings = db
      ? await db.collection('settings').findOne({ id: 'main' })
      : readLocal('settings').find((s) => s.id === 'main')
    return sendSuccess(settings ? visitorDoc('settings', settings) : {})
  }

  if (section === 'products' && !id) {
    const paging = readPaging(request, 40)
    const query = { published: { $ne: false } }
    for (const field of ['category', 'subcategory']) if (paging.params.get(field)) query[field] = paging.params.get(field)
    if (paging.params.get('featured') === 'true') query.featured = true
    return sendSuccess(await listPage(db, 'products', paging, query, (p) =>
      p.published !== false
      && (!query.category || p.category === query.category)
      && (!query.subcategory || p.subcategory === query.subcategory)
      && (!query.featured || p.featured), (p) => visitorDoc('products', p)))
  }

  if (section === 'products' && id) {
    const product = await findByIdOrSlug(db, 'products', id)
    if (!product || product.published === false) throw notFound('Product')
    const related = db
      ? await db.collection('products').find({ subcategory: product.subcategory, _id: { $ne: product._id }, published: { $ne: false } }).limit(4).toArray()
      : readLocal('products').filter((p) => p.subcategory === product.subcategory && p.id !== product.id && p.published !== false).slice(0, 4)
    return sendSuccess({ ...visitorDoc('products', product), related: related.map((p) => visitorDoc('products', p)) })
  }

  if (section === 'hero' && !id) {
    const slides = (await listOrdered(db, 'heroSlides')).filter((h) => h.active !== false)
    return sendSuccess(slides.map((h) => visitorDoc('heroSlides', h)))
  }

  if (section === 'gallery' && !id) return sendSuccess(await listPublicGallery(db))

  if (section === 'blogs' && !id) {
    return sendSuccess(await listPage(db, 'blogs', readPaging(request, 12), { status: 'published' }, (b) => b.status === 'published', (b) => visitorDoc('blogs', b)))
  }
  if (section === 'blogs' && id) {
    const blog = await findByIdOrSlug(db, 'blogs', id)
    if (!blog || blog.status !== 'published') throw notFound('Blog')
    return sendSuccess(visitorDoc('blogs', blog))
  }
  return null
}

/* ------------------------------ Admin routes ------------------------------ */

async function dashboardStats(db, admin) {
  const rows = async (collection, query, filter) => (db
    ? db.collection(collection).countDocuments(query)
    : readLocal(collection).filter(filter).length)
  const recent = async (collection) => (db
    ? db.collection(collection).find({}).sort({ createdAt: -1 }).limit(5).toArray()
    : [...readLocal(collection)].sort(newestFirst).slice(0, 5))
  const everything = () => true

  const [totalProducts, categories, featuredProducts, totalInquiries, newInquiries, publishedBlogs, galleryImages, recentInquiries, recentProducts] = await Promise.all([
    rows('products', {}, everything),
    db ? db.collection('products').distinct('category') : [...new Set(readLocal('products').map((p) => p.category))],
    rows('products', { featured: true }, (p) => p.featured),
    rows('inquiries', {}, everything),
    rows('inquiries', { status: 'NEW' }, (i) => i.status === 'NEW'),
    rows('blogs', { status: 'published' }, (b) => b.status === 'published'),
    rows('gallery', {}, everything),
    INQUIRY_ROLES.includes(admin.role) ? recent('inquiries') : [],
    recent('products')
  ])
  return {
    totalProducts,
    totalCollections: categories.length,
    featuredProducts,
    totalInquiries,
    newInquiries,
    publishedBlogs,
    galleryImages,
    recentInquiries: recentInquiries.map(publicDoc),
    recentProducts: recentProducts.map(publicDoc),
    systemStatus: {
      database: db ? 'CONNECTED' : 'FALLBACK_LOCAL_JSON',
      cloudinary: process.env.CLOUDINARY_API_KEY ? 'CONFIGURED' : 'NOT_CONFIGURED',
      smtp: emailReady() ? 'CONFIGURED' : 'NOT_CONFIGURED'
    }
  }
}

async function uploadImage(request) {
  const file = (await request.formData()).get('file')
  if (!file || typeof file === 'string') throw invalid('No file was provided.')
  if (file.size > 10 * 1024 * 1024) throw invalid('File size exceeds limit of 10MB.')
  if (!IMAGE_TYPES.includes(file.type)) {
    throw invalid('Invalid file type. Only JPEG, PNG, GIF, WEBP, HEIC, and AVIF images are allowed.')
  }
  try {
    const result = await uploadToCloudinary(Buffer.from(await file.arrayBuffer()))
    return sendSuccess({
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      width: result.width,
      height: result.height
    })
  } catch (err) {
    console.error('Cloudinary upload failure:', err.message)
    return sendError('IMAGE_UPLOAD_FAILED', 'The image could not be uploaded. Please try again.', 500)
  }
}

// Products and blogs: a paged list, and items that have a slug.
async function sluggedRoute(request, db, method, id, { collection, label, defaults, listQuery, listFilter }) {
  if (!id && method === 'GET') {
    const paging = readPaging(request, 20)
    return sendSuccess(await listPage(db, collection, paging, listQuery?.(paging.params) || {}, listFilter?.(paging.params) || (() => true)))
  }
  if (!id && method === 'POST') {
    const body = pick(await readJson(request), FIELDS[collection])
    if (typeof body.title !== 'string' || !body.title.trim()) throw invalid(`${label} title is required.`)
    const now = new Date()
    const doc = {
      ...defaults, ...body,
      id: randomUUID(), createdAt: now, updatedAt: now,
      slug: await uniqueSlug(db, collection, body.slug || body.title)
    }
    return sendSuccess(await insertRow(db, collection, doc), 201)
  }
  if (id && method === 'PUT') {
    const changes = pick(await readJson(request), FIELDS[collection])
    const existing = await findById(db, collection, id)
    if (!existing) throw notFound(label)
    if (changes.slug !== undefined || changes.title !== undefined) {
      changes.slug = await editedSlug(db, collection, existing, changes)
    }
    await updateRow(db, collection, id, { ...changes, updatedAt: new Date() }, label)
    return sendSuccess({ ok: true })
  }
  if (id && method === 'DELETE') {
    await deleteRow(db, collection, id, label)
    return sendSuccess({ ok: true })
  }
  return null
}

// Hero slides and the Daily Atelier gallery: short lists in a hand-picked order.
async function orderedRoute(request, db, method, id, { collection, label, defaults, required }) {
  if (!id && method === 'GET') return sendSuccess(await listOrdered(db, collection))
  if (!id && method === 'POST') {
    const body = pick(await readJson(request), FIELDS[collection])
    if (required.some((field) => !body[field])) throw invalid(`${label} needs: ${required.join(', ')}.`)
    const now = new Date()
    const doc = { ...defaults, ...body, image: await storeImage(body.image), id: randomUUID(), createdAt: now, updatedAt: now }
    return sendSuccess(await insertRow(db, collection, doc), 201)
  }
  if (id && method === 'PUT') {
    const changes = pick(await readJson(request), FIELDS[collection])
    if (changes.image) changes.image = await storeImage(changes.image)
    await updateRow(db, collection, id, { ...changes, updatedAt: new Date() }, label)
    return sendSuccess({ ok: true })
  }
  if (id && method === 'DELETE') {
    await deleteRow(db, collection, id, label)
    return sendSuccess({ ok: true })
  }
  return null
}

async function inquiriesRoute(request, db, method, id) {
  if (!id && method === 'GET') {
    const paging = readPaging(request, 20)
    const status = paging.params.get('status')
    const q = paging.params.get('q')
    const query = {}
    if (status) query.status = status
    if (q) query.$or = ['name', 'email', 'message'].map((field) => ({ [field]: contains(q) }))
    return sendSuccess(await listPage(db, 'inquiries', paging, query, (i) =>
      (!status || i.status === status)
      && (!q || [i.name, i.email, i.message].some((v) => v?.toLowerCase().includes(q.toLowerCase())))))
  }
  if (id && method === 'PUT') {
    const { status } = await readJson(request)
    if (!INQUIRY_STATUSES.includes(status)) throw invalid('Invalid status tag.')
    await updateRow(db, 'inquiries', id, { status }, 'Inquiry')
    return sendSuccess({ ok: true })
  }
  if (id && method === 'DELETE') {
    await deleteRow(db, 'inquiries', id, 'Inquiry')
    return sendSuccess({ ok: true })
  }
  return null
}

async function usersRoute(request, db, method, id, caller) {
  const checkPassword = (password) => {
    if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
      throw invalid(`Password must be at least ${MIN_PASSWORD} characters long.`)
    }
  }

  if (!id && method === 'GET') {
    const admins = db ? await db.collection('admins').find({}).toArray() : readLocal('admins')
    return sendSuccess(admins.map(({ passwordHash, ...admin }) => publicDoc(admin)))
  }
  if (!id && method === 'POST') {
    const { email, password, role, name } = await readJson(request)
    if (typeof email !== 'string' || typeof name !== 'string' || !email || !password || !role || !name) {
      throw invalid('Email, password, role, and name are required.')
    }
    if (!EMAIL_PATTERN.test(email)) throw invalid('Invalid email format.')
    checkPassword(password)
    if (!ALL_ROLES.includes(role)) throw invalid('Invalid role selection.')

    const address = email.trim().toLowerCase()
    const exists = db
      ? await db.collection('admins').findOne({ email: address })
      : readLocal('admins').some((a) => a.email === address)
    if (exists) throw new ApiError(409, 'CONFLICT', 'Admin user already exists.')

    const doc = { id: randomUUID(), email: address, passwordHash: await bcrypt.hash(password, 10), role, name, createdAt: new Date() }
    await insertRow(db, 'admins', doc)
    const { passwordHash, ...rest } = doc
    return sendSuccess(rest, 201)
  }
  if (id && method === 'PUT') {
    const body = await readJson(request)
    const changes = pick(body, ['name', 'role'])
    if (changes.role !== undefined && !ALL_ROLES.includes(changes.role)) throw invalid('Invalid role selection.')
    if (body.password) {
      checkPassword(body.password)
      changes.passwordHash = await bcrypt.hash(body.password, 10)
    }
    await updateRow(db, 'admins', id, changes, 'Admin user')
    return sendSuccess({ ok: true })
  }
  if (id && method === 'DELETE') {
    if (publicDoc(caller).id === id) throw new ApiError(400, 'BAD_REQUEST', 'You cannot delete your own admin account.')
    await deleteRow(db, 'admins', id, 'Admin user')
    return sendSuccess({ ok: true })
  }
  return null
}

async function adminRoute(request, db, method, [section, id]) {
  const allow = (roles) => requireAdmin(request, db, roles)

  switch (section) {
    case 'session':
      await allow(ALL_ROLES)
      return method === 'GET' ? sendSuccess({ ok: true }) : null
    case 'dashboard': {
      const admin = await allow(ALL_ROLES)
      return id === 'stats' && method === 'GET' ? sendSuccess(await dashboardStats(db, admin)) : null
    }
    case 'upload':
      await allow(CONTENT_ROLES)
      return method === 'POST' ? uploadImage(request) : null
    case 'products':
      await allow(CONTENT_ROLES)
      return sluggedRoute(request, db, method, id, {
        collection: 'products',
        label: 'Product',
        defaults: { published: true, featured: false, displayOrder: 999, images: [] },
        listQuery: (params) => ({
          ...(params.get('category') ? { category: params.get('category') } : {}),
          ...(params.get('q') ? { $or: [{ title: contains(params.get('q')) }, { description: contains(params.get('q')) }] } : {})
        }),
        listFilter: (params) => (p) => {
          const q = params.get('q')?.toLowerCase()
          return (!params.get('category') || p.category === params.get('category'))
            && (!q || [p.title, p.description].some((v) => v?.toLowerCase().includes(q)))
        }
      })
    case 'blogs':
      await allow(CONTENT_ROLES)
      return sluggedRoute(request, db, method, id, {
        collection: 'blogs',
        label: 'Blog',
        defaults: { status: 'draft', excerpt: '', content: '', cover: '' }
      })
    case 'hero':
      await allow(CONTENT_ROLES)
      return orderedRoute(request, db, method, id, {
        collection: 'heroSlides',
        label: 'Hero slide',
        defaults: { order: 999, active: true, ctaTarget: 'women' },
        required: ['title', 'image']
      })
    case 'gallery':
      await allow(CONTENT_ROLES)
      return orderedRoute(request, db, method, id, {
        collection: 'gallery',
        label: 'Gallery item',
        defaults: { order: 999, link: '', published: true, caption: '', alt: '' },
        required: ['image']
      })
    case 'inquiries':
      await allow(INQUIRY_ROLES)
      return inquiriesRoute(request, db, method, id)
    case 'users':
      return usersRoute(request, db, method, id, await allow(['SUPER_ADMIN']))
    case 'settings': {
      await allow(['SUPER_ADMIN'])
      if (method !== 'PUT') return null
      const changes = pick(await readJson(request), FIELDS.settings)
      if (Object.keys(changes).length === 0) throw invalid('Nothing to update.')
      if (db) {
        await db.collection('settings').updateOne({ id: 'main' }, { $set: changes }, { upsert: true })
      } else {
        const others = readLocal('settings').filter((s) => s.id !== 'main')
        const current = readLocal('settings').find((s) => s.id === 'main')
        writeLocal('settings', [...others, { ...current, id: 'main', ...changes }])
      }
      return sendSuccess({ ok: true })
    }
    default:
      return null
  }
}

/* ------------------------------ Entry point ------------------------------ */

const SHOWN_ON_SITE = ['products', 'blogs', 'hero', 'gallery', 'settings']

async function respond(request, segments) {
  const method = request.method
  if (SHARED_API) { // this copy of the website has no API of its own
    const refreshed = method === 'POST' && segments.join('/') === 'refresh' && await refreshPages(request)
    return refreshed ? sendSuccess({ ok: true }) : noRoute()
  }

  let db
  try {
    db = await getDb()
    if (!db && process.env.NODE_ENV === 'production') throw new Error('MONGO_URL is not set.')
  } catch (err) {
    console.error('Database unavailable:', err.message)
    return sendError('DATABASE_UNAVAILABLE', 'The service is temporarily unavailable. Please try again in a moment.', 503)
  }

  try {
    const isAdmin = segments[0] === 'admin'
    const response = isAdmin
      ? await adminRoute(request, db, method, segments.slice(1))
      : await publicRoute(request, db, method, segments)
    if (!response) return noRoute()

    if (isAdmin && method !== 'GET' && response.ok && SHOWN_ON_SITE.includes(segments[1])) {
      revalidatePath('/', 'layout') // show the change on the public pages now
      await refreshWebsite(request)
    }
    return response
  } catch (err) {
    if (err instanceof ApiError) return sendError(err.code, err.message, err.status)
    console.error('API error:', err)
    return sendError('INTERNAL_SERVER_ERROR', 'An internal server error occurred.', 500)
  }
}

async function handle(request, { params }) {
  const { path = [] } = await params
  return applyCors(request, await respond(request, path))
}

export async function OPTIONS(request) {
  return applyCors(request, new NextResponse(null, { status: 204 }))
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE }
