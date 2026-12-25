// End-to-end tests for the real API (apps/web/app/api).
//
// They create and delete data, so they only run against a local database:
//   1. Start MongoDB locally.
//   2. Start the web app with MONGO_URL, DB_NAME and AUTH_SECRET set.
//   3. Run with the same values:
//      API_URL=http://localhost:3000 MONGO_URL=mongodb://127.0.0.1:27017 \
//      DB_NAME=wardrobe_test AUTH_SECRET=... node --test tests/api.test.js
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const http = require('node:http')
const { MongoClient } = require('mongodb')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const API_URL = process.env.API_URL || 'http://localhost:3000'
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017'
const DB_NAME = process.env.DB_NAME || 'wardrobe_test'
const ADMIN_ORIGIN = 'https://admin.wardrobetalks.in'

const isLocal = (url) => /^[a-z]+:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url)
if (!isLocal(MONGO_URL) || !isLocal(API_URL)) {
  throw new Error('These tests delete data. API_URL and MONGO_URL must point at this computer.')
}

const PASSWORD = crypto.randomBytes(12).toString('hex')
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

let client
let db
let superToken
let ipCounter = 0

// Each call can use its own address so one test cannot rate-limit another.
const newIp = () => `10.1.${Math.floor(++ipCounter / 250)}.${ipCounter % 250}`

async function call(path, { method = 'GET', body, token, headers = {}, ip = newIp() } = {}) {
  const res = await fetch(`${API_URL}/api${path}`, {
    method,
    redirect: 'manual',
    headers: {
      'x-forwarded-for': ip,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
  })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch {}
  return { status: res.status, headers: res.headers, json, text }
}

// fetch() always sends its own Sec-Fetch-Mode, so a typed address has to be imitated without it.
const openInBrowser = (path) => new Promise((resolve, reject) => {
  http.get(`${API_URL}/api${path}`, { headers: { 'Sec-Fetch-Mode': 'navigate' } }, (res) => { res.resume(); resolve(res.statusCode) }).on('error', reject)
})

const login = (email, password = PASSWORD, ip) => call('/auth/login', { method: 'POST', body: { email, password }, ip })

before(async () => {
  client = await new MongoClient(MONGO_URL).connect()
  db = client.db(DB_NAME)
  await db.dropDatabase()
  const passwordHash = bcrypt.hashSync(PASSWORD, 10)
  await db.collection('admins').insertMany([
    { id: 'super', email: 'super@example.test', passwordHash, role: 'SUPER_ADMIN', name: 'Super' },
    { id: 'content', email: 'content@example.test', passwordHash, role: 'CONTENT_MANAGER', name: 'Content' },
    { id: 'leaver', email: 'leaver@example.test', passwordHash, role: 'SUPER_ADMIN', name: 'Leaver' }
  ])
  await db.collection('settings').insertOne({ id: 'main', brandTagline: 'Test' })
  superToken = (await login('super@example.test')).json.data.token
  assert.ok(superToken)
})

after(async () => {
  await db.dropDatabase()
  await client.close()
})

test('a new gallery item gets an id even when the admin form sends a blank one', async () => {
  const created = await call('/admin/gallery', {
    method: 'POST', token: superToken,
    body: { id: '', image: 'https://example.test/a.jpg', caption: 'new', alt: '', link: '', published: true }
  })
  assert.equal(created.status, 201)
  assert.ok(created.json.data.id, 'id must not be blank')

  const removed = await call(`/admin/gallery/${created.json.data.id}`, { method: 'DELETE', token: superToken })
  assert.equal(removed.status, 200)
  assert.equal(await db.collection('gallery').countDocuments({ caption: 'new' }), 0)
})

test('gallery items already saved with a blank id can be edited and deleted one at a time', async () => {
  await db.collection('gallery').insertMany([
    { id: '', image: 'https://example.test/1.jpg', caption: 'blank-1', published: true, order: 1 },
    { id: '', image: 'https://example.test/2.jpg', caption: 'blank-2', published: true, order: 2 }
  ])
  const list = await call('/admin/gallery', { token: superToken })
  const [one, two] = list.json.data.filter((g) => g.caption.startsWith('blank-'))
  assert.ok(one.id && two.id && one.id !== two.id, 'every item needs its own usable id')

  assert.equal((await call(`/admin/gallery/${two.id}`, { method: 'PUT', token: superToken, body: { ...two, caption: 'blank-2-edited' } })).status, 200)
  assert.equal((await call(`/admin/gallery/${one.id}`, { method: 'DELETE', token: superToken })).status, 200)

  const left = await db.collection('gallery').find({ caption: /^blank-/ }).toArray()
  assert.deepEqual(left.map((g) => g.caption), ['blank-2-edited'])
})

test('products, slides and blogs also ignore a client-sent id', async () => {
  for (const [path, body] of [
    ['/admin/products', { id: '', title: 'P', images: [] }],
    ['/admin/hero', { id: '', title: 'H', image: 'https://example.test/h.jpg' }],
    ['/admin/blogs', { id: '', title: 'B' }]
  ]) {
    const res = await call(path, { method: 'POST', token: superToken, body })
    assert.equal(res.status, 201, path)
    assert.ok(res.json.data.id, `${path} id`)
    assert.equal((await call(`${path}/${res.json.data.id}`, { method: 'DELETE', token: superToken })).status, 200, path)
  }
})

test('deleting or editing something that does not exist reports 404', async () => {
  for (const path of ['gallery', 'hero', 'blogs', 'products', 'inquiries', 'users']) {
    assert.equal((await call(`/admin/${path}/nope`, { method: 'DELETE', token: superToken })).status, 404, path)
  }
  assert.equal((await call('/admin/gallery/nope', { method: 'PUT', token: superToken, body: { caption: 'x' } })).status, 404)
})

test('the public gallery list never contains image data, and serves it from a cached address', async () => {
  await db.collection('gallery').insertOne({ id: 'inline', image: PIXEL, caption: 'inline', published: true, createdAt: new Date() })
  await db.collection('gallery').insertOne({ id: 'hidden', image: PIXEL, caption: 'hidden', published: false, createdAt: new Date() })
  const list = await call('/gallery')
  assert.ok(!list.text.includes('data:image'), 'base64 leaked into the list')
  const item = list.json.data.find((g) => g.id === 'inline')
  const img = await fetch(`${API_URL}${item.image}`)
  assert.equal(img.status, 200)
  assert.equal(img.headers.get('content-type'), 'image/png')
  assert.match(img.headers.get('cache-control'), /immutable/)
  assert.deepEqual(Buffer.from(await img.arrayBuffer()), Buffer.from(PIXEL.split(',')[1], 'base64'))
  assert.equal((await call('/media/gallery/hidden')).status, 404)
})

test('the published default password no longer signs anyone in', async () => {
  const res = await login('admin@wardrobetalks.com', 'wardrobe' + '@2025')
  assert.equal(res.status, 401)
  assert.equal(await db.collection('admins').countDocuments({ email: 'admin@wardrobetalks.com' }), 0)
})

test('a token signed with the old public fallback key is refused', async () => {
  const forged = jwt.sign({ id: 'super', email: 'super@example.test', role: 'SUPER_ADMIN' }, ['local', 'auth', 'secret', 'secure', 'key', '12345'].join('_'))
  assert.equal((await call('/admin/users', { token: forged })).status, 401)
})

test('a deleted admin loses access straight away', async () => {
  const token = (await login('leaver@example.test')).json.data.token
  assert.equal((await call('/admin/users', { token })).status, 200)
  assert.equal((await call('/admin/users/leaver', { method: 'DELETE', token: superToken })).status, 200)
  assert.equal((await call('/admin/users', { token })).status, 401)
})

test('roles are enforced', async () => {
  const token = (await login('content@example.test')).json.data.token
  assert.equal((await call('/admin/gallery', { token })).status, 200)
  assert.equal((await call('/admin/users', { token })).status, 403)
  assert.equal((await call('/admin/inquiries', { token })).status, 403)
  assert.equal((await call('/admin/settings', { method: 'PUT', token, body: { brandTagline: 'x' } })).status, 403)
  await call('/inquiries', { method: 'POST', body: { name: 'Private', email: 'p@example.test', message: 'hello' } })
  const stats = await call('/admin/dashboard/stats', { token })
  assert.deepEqual(stats.json.data.recentInquiries, [], 'content managers must not see enquiries')
})

test('repeated wrong passwords are blocked', async () => {
  const ip = '10.9.9.9'
  const codes = []
  for (let i = 0; i < 12; i++) codes.push((await login('super@example.test', 'wrong', ip)).status)
  assert.equal(codes[0], 401)
  assert.equal(codes.at(-1), 429)
  assert.equal((await login('super@example.test')).status, 200, 'other visitors are not affected')
})

test('faked addresses do not get round the limit', async () => {
  const codes = []
  for (let i = 0; i < 12; i++) {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': `10.7.7.${i}, 10.9.9.10`,
        'x-nf-client-connection-ip': `10.8.8.${i}`
      },
      body: JSON.stringify({ email: 'super@example.test', password: 'wrong' })
    })
    codes.push(res.status)
  }
  assert.equal(codes[0], 401)
  assert.equal(codes.at(-1), 429)
})

test('enquiries are validated, stored and limited', async () => {
  const good = { name: 'Asha', email: 'asha@example.test', message: 'Hello', status: 'CLOSED', role: 'x' }
  const res = await call('/inquiries', { method: 'POST', body: good })
  assert.equal(res.status, 201)
  const saved = await db.collection('inquiries').findOne({ name: 'Asha' })
  assert.equal(saved.status, 'NEW')
  assert.equal(saved.role, undefined)
  for (const bad of [{ ...good, email: 'nope' }, { ...good, name: '' }, { ...good, message: { $gt: '' } }, { ...good, message: 'x'.repeat(6000) }]) {
    assert.equal((await call('/inquiries', { method: 'POST', body: bad })).status, 400)
  }
  assert.equal((await call('/inquiries', { method: 'POST', body: '{not json' })).status, 400)
  const ip = '10.8.8.8'
  let last
  for (let i = 0; i < 25; i++) last = (await call('/inquiries', { method: 'POST', body: good, ip })).status
  assert.equal(last, 429)
})

test('searching enquiries with special characters does not fail', async () => {
  assert.equal((await call('/admin/inquiries?q=%2B91(', { token: superToken })).status, 200)
})

test('drafts and hidden designs are not public', async () => {
  await db.collection('products').insertOne({ id: 'draft-p', slug: 'draft-p', title: 'Draft', published: false })
  await db.collection('blogs').insertOne({ id: 'draft-b', slug: 'draft-b', title: 'Draft', status: 'draft' })
  assert.equal((await call('/products/draft-p')).status, 404)
  assert.equal((await call('/blogs/draft-b')).status, 404)
})

test('display order decides which design comes first on a collection page', async () => {
  for (const [title, displayOrder] of [['Order One', 1], ['Order Two', 2], ['Order None', undefined]]) {
    await call('/admin/products', { method: 'POST', token: superToken, body: { title, displayOrder, category: 'Men', subcategory: 'Sherwani' } })
  }
  const html = await (await fetch(`${API_URL}/men`)).text()
  const shown = [...html.matchAll(/<h[1-6][^>]*>(Order \w+)</g)].map((m) => m[1])
  assert.deepEqual(shown, ['Order One', 'Order Two', 'Order None'])
})

test('odd paging values are handled', async () => {
  for (const q of ['limit=abc', 'limit=-5', 'page=-1', 'page=0&limit=0']) {
    assert.equal((await call(`/products?${q}`)).status, 200, q)
  }
  assert.ok((await call('/products?limit=100000')).json.data.limit <= 100)
})

test('unknown fields cannot be written', async () => {
  const { json } = await call('/admin/products', { method: 'POST', token: superToken, body: { title: 'Field test', slug: 'dyed, embroidered and stitched', evil: 1 } })
  assert.equal(json.data.evil, undefined)
  assert.equal(json.data.slug, 'dyed-embroidered-and-stitched')
  await call('/admin/users/content', { method: 'PUT', token: superToken, body: { passwordHash: 'x', name: 'Renamed' } })
  const user = await db.collection('admins').findOne({ id: 'content' })
  assert.equal(user.name, 'Renamed')
  assert.notEqual(user.passwordHash, 'x')
  assert.equal((await call('/admin/users/content', { method: 'PUT', token: superToken, body: { role: 'KING' } })).status, 400)
})

test('only our own sites may call the admin API from a browser', async () => {
  const preflight = (origin) => call('/admin/gallery/abc', {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Method': 'DELETE', 'Access-Control-Request-Headers': 'authorization' }
  })
  const ok = await preflight(ADMIN_ORIGIN)
  assert.ok(ok.status < 300)
  assert.equal(ok.headers.get('access-control-allow-origin'), ADMIN_ORIGIN)
  assert.match(ok.headers.get('access-control-allow-methods'), /DELETE/)
  assert.equal((await preflight('https://evil.example')).headers.get('access-control-allow-origin'), null)
  const read = (origin) => call('/settings', { headers: { Origin: origin } })
  assert.equal((await read('https://wardrobetalks.in')).headers.get('access-control-allow-origin'), 'https://wardrobetalks.in')
  assert.equal((await read('https://evil.example')).headers.get('access-control-allow-origin'), null)
})

test('visitors never receive fields the website does not show', async () => {
  const secret = { price: 95000, inStock: true, internalNote: 'private' }
  const row = { title: 'Secret fields', description: 'd', category: 'Women', subcategory: 'Secret', images: [], published: true, createdAt: new Date() }
  await db.collection('products').insertMany([
    { ...row, ...secret, id: 'secret-1', slug: 'secret-1' }, { ...row, ...secret, id: 'secret-2', slug: 'secret-2' }
  ])
  await db.collection('blogs').insertOne({ ...secret, id: 'secret-b', slug: 'secret-b', title: 'B', content: 'c', status: 'published', createdAt: new Date() })
  await db.collection('settings').updateOne({ id: 'main' }, { $set: { internalNote: 'private' } }, { upsert: true })
  for (const path of ['/products?limit=100', '/products/secret-1', '/blogs', '/blogs/secret-b', '/hero', '/gallery', '/settings']) {
    const { status, text } = await call(path)
    assert.equal(status, 200, path)
    assert.doesNotMatch(text, /price|inStock|internalNote|"published"|"_id"/, path)
  }
  const page = await fetch(`${API_URL}/product/secret-1`)
  assert.equal(page.status, 200)
  assert.doesNotMatch(await page.text(), /95000|inStock|internalNote/)
  const admin = await call('/admin/products?q=Secret%20fields', { token: superToken })
  assert.equal(admin.json.data.items[0].price, 95000, 'the admin still sees everything')
})

test('the API shows nothing to someone who types its address', async () => {
  for (const path of ['', '/root', '/users', '/inquiries', '/health']) assert.equal((await call(path)).status, 404, path)
  for (const path of ['/products', '/settings', '/hero', '/gallery', '/blogs']) {
    assert.equal(await openInBrowser(path), 404, path)
  }
})

test('only a signed-in admin passes the check used to refresh the website', async () => {
  assert.equal((await call('/admin/session')).status, 401)
  assert.equal((await call('/admin/session', { token: 'made-up' })).status, 401)
  assert.equal((await call('/admin/session', { token: superToken })).status, 200)
  assert.equal((await call('/refresh', { method: 'POST', token: superToken })).status, 404, 'the API itself has no refresh address')
})

test('email counts as set up only when every email setting is filled in', async () => {
  const { json } = await call('/admin/dashboard/stats', { token: superToken })
  const names = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'INQUIRY_TO']
  assert.equal(json.data.systemStatus.smtp, names.every((name) => process.env[name]) ? 'CONFIGURED' : 'NOT_CONFIGURED')
})
