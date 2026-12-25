import { SITE_URL } from '@/lib/site'

export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: ['/', '/api/media/'], disallow: ['/api/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
