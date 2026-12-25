import { SITE_URL } from '@/lib/site'

export const dynamic = 'force-static'

// Written by hand because Next.js has no setting for Content-Signal. It says that the site may be
// used in search results and AI answers, but not to train AI models.
export function GET() {
  return new Response(`User-Agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /
Allow: /api/media/
Disallow: /api/

Host: ${SITE_URL}
Sitemap: ${SITE_URL}/sitemap.xml
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
