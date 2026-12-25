import { createHash, randomBytes } from 'crypto'
import jwt from 'jsonwebtoken'
import { ADMIN_URL, SITE_URL } from './site'
import { readLocal } from './local-store'

// Values that have appeared in this project's public source code, so are not secret.
const PUBLISHED_SECRETS = ['local_auth_secret_secure_key_12345']

function authSecret() {
  const configured = process.env.AUTH_SECRET
  if (configured && !PUBLISHED_SECRETS.includes(configured) && !configured.startsWith('generate_a_')) return configured
  // The database address holds a password only the server knows, so a key made from
  // it cannot be guessed. Setting AUTH_SECRET is still the better option.
  if (process.env.MONGO_URL) return createHash('sha256').update(`wt-auth:${process.env.MONGO_URL}`).digest('hex')
  if (!globalThis.__wtDevSecret) globalThis.__wtDevSecret = randomBytes(32).toString('hex')
  return globalThis.__wtDevSecret
}

export const signSession = (admin) =>
  jwt.sign({ id: admin.id, email: admin.email, role: admin.role }, authSecret(), { expiresIn: '7d' })

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

// Checks the session and that the account still exists with the same role, so a
// removed admin loses access immediately instead of when the session expires.
export async function requireAdmin(request, db, roles = []) {
  const unauthorized = new ApiError(401, 'UNAUTHORIZED', 'Missing or invalid token.')
  const header = request.headers.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : request.cookies.get('wt_session')?.value
  if (!token) throw unauthorized

  let session
  try {
    session = jwt.verify(token, authSecret(), { algorithms: ['HS256'] })
  } catch {
    throw unauthorized
  }
  if (typeof session.email !== 'string') throw unauthorized

  const admin = db
    ? await db.collection('admins').findOne({ email: session.email })
    : readLocal('admins').find((a) => a.email === session.email)
  if (!admin || admin.id !== session.id || admin.role !== session.role) throw unauthorized
  if (roles.length > 0 && !roles.includes(admin.role)) throw new ApiError(403, 'FORBIDDEN', 'Access denied for this role.')
  return admin
}

const ALLOWED_ORIGINS = new Set([
  SITE_URL,
  'https://www.wardrobetalks.in',
  'https://wardrobe-talks-couture.netlify.app',
  'https://wardrobe-talks-admin.netlify.app',
  ADMIN_URL,
  ...(process.env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean)
])

function isAllowedOrigin(origin) {
  return ALLOWED_ORIGINS.has(origin)
    || /^https:\/\/[a-z0-9-]+--wardrobe-talks-(admin|couture)\.netlify\.app$/.test(origin)
    || (process.env.NODE_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
}

// Public content can be read from anywhere. Everything else is limited to our own sites.
export function applyCors(request, response, isPublicRead) {
  const origin = request.headers.get('origin')
  if (isPublicRead) {
    response.headers.set('Access-Control-Allow-Origin', '*')
    return response
  }
  response.headers.append('Vary', 'Origin')
  if (origin && isAllowedOrigin(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin)
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    response.headers.set('Access-Control-Max-Age', '600')
  }
  return response
}

// Visitors can fake both headers. Netlify always overwrites its own one. Elsewhere, only the last
// forwarded address is safe to use, because the hosting company's own network adds it.
export function clientIp(request) {
  return (process.env.NEXT_PUBLIC_ON_NETLIFY && request.headers.get('x-nf-client-connection-ip'))
    || (request.headers.get('x-forwarded-for') || '').split(',').at(-1).trim()
    || 'unknown'
}

// Counts attempts in the database because each serverless instance has its own memory.
// Returns true when there have been more than `max` in the current time window.
export async function tooManyAttempts(db, name, max, windowSeconds) {
  if (!db) return false
  const slot = Math.floor(Date.now() / 1000 / windowSeconds)
  const row = await db.collection('rateLimits').findOneAndUpdate(
    { _id: `${name}:${slot}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * windowSeconds * 1000) } },
    { upsert: true, returnDocument: 'after' }
  )
  return row.count > max
}

export const clearAttempts = (db, name, windowSeconds) =>
  db?.collection('rateLimits').deleteOne({ _id: `${name}:${Math.floor(Date.now() / 1000 / windowSeconds)}` })
