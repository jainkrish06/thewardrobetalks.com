import { revalidatePath } from 'next/cache'
import { SHARED_API, SITE_URL } from './site'

// The live website runs apart from the API and keeps ready-made pages. Without a message from
// the API, a change made in the admin could take a few minutes to show there.
const WEBSITE = process.env.WEBSITE_URL || (process.env.NEXT_PUBLIC_ON_NETLIFY ? SITE_URL : '')

// API side: asks the website to make its pages again. A failure only means a slower update.
export async function refreshWebsite(request) {
  const authorization = request.headers.get('authorization')
  if (!WEBSITE || !authorization) return
  try {
    const res = await fetch(`${WEBSITE}/api/refresh`, {
      method: 'POST', headers: { authorization }, cache: 'no-store', signal: AbortSignal.timeout(5000)
    })
    if (!res.ok) throw new Error(`The website answered ${res.status}.`)
  } catch (err) {
    console.warn('The website was not refreshed straight away:', err.message)
  }
}

// Website side: only does it when the API confirms that a signed-in admin is asking.
export async function refreshPages(request) {
  const authorization = request.headers.get('authorization') || ''
  if (!authorization.startsWith('Bearer ')) return false
  try {
    const res = await fetch(`${SHARED_API}/api/admin/session`, {
      headers: { authorization }, cache: 'no-store', signal: AbortSignal.timeout(4000)
    })
    if (!res.ok) return false
  } catch {
    return false
  }
  revalidatePath('/', 'layout')
  return true
}
