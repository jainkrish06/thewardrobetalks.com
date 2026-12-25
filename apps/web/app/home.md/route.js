import { siteSummary } from '@/lib/site-summary'

export const dynamic = 'force-dynamic'

// next.config.js sends requests for the home page here when they ask for Markdown. Both share
// one address, so this copy must never be stored: a visitor could be given it as the home page.
export async function GET() {
  return new Response(await siteSummary(), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'private, no-store', Vary: 'Accept' }
  })
}
