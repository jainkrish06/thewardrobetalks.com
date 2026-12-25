import { siteSummary } from '@/lib/site-summary'

export const revalidate = 300

export async function GET() {
  return new Response(await siteSummary(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
