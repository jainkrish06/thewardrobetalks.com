export const dynamic = 'force-static'

// The admin is private. Search engines are kept out by the X-Robots-Tag header in next.config.js,
// which they can only see if they may open the page, so nothing is blocked here.
export function GET() {
  return new Response(`User-Agent: *
Content-Signal: search=no, ai-input=no, ai-train=no
Allow: /
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
