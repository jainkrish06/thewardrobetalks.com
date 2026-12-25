const sharedApi = process.env.NEXT_PUBLIC_SHARED_API

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Pictures are resized by the hosts they come from (see lib/images.js).
  images: { unoptimized: true },
  serverExternalPackages: ['mongodb'],
  // Netlify sets NETLIFY during its builds. Its image service resizes our own pictures.
  env: { NEXT_PUBLIC_ON_NETLIFY: process.env.NETLIFY ? '1' : '' },
  async redirects() {
    return [
      // Netlify does this itself; other hosts do not.
      { source: '/:path*', has: [{ type: 'host', value: 'www.wardrobetalks.in' }], destination: 'https://wardrobetalks.in/:path*', permanent: true },
      { source: '/favicon.ico', destination: '/icon.svg', permanent: true },
      { source: '/admin', destination: 'https://admin.wardrobetalks.in', permanent: false },
    ]
  },
  // Without its own database, the website passes requests for public content on to the API project.
  async rewrites() {
    return {
      beforeFiles: [
        // AI assistants that ask for Markdown get a short text version of the home page.
        { source: '/', has: [{ type: 'header', key: 'accept', value: '.*text/markdown.*' }], destination: '/home.md' },
        ...(sharedApi
          ? [{ source: '/api/:path(products|blogs|hero|gallery|settings|media)/:rest*', destination: `${sharedApi}/api/:path/:rest*` }]
          : [])
      ]
    }
  },
  // Cross-origin access is set per request in lib/api-security.js.
  async headers() {
    return [
      { source: '/', headers: [{ key: 'Link', value: '</llms.txt>; rel="alternate"; type="text/plain"' }] },
      {
        source: '/(.*)',
        headers: [
          ...(process.env.NETLIFY ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }]), // Netlify adds its own
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
}

module.exports = nextConfig
