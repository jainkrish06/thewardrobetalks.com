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
      { source: '/favicon.ico', destination: '/icon.svg', permanent: true },
      { source: '/admin', destination: 'https://admin.wardrobetalks.in', permanent: false },
    ]
  },
  // Without its own database, the website passes requests for public content on to the API project.
  async rewrites() {
    return {
      beforeFiles: sharedApi
        ? [{ source: '/api/:path(products|blogs|hero|gallery|settings|media)/:rest*', destination: `${sharedApi}/api/:path/:rest*` }]
        : []
    }
  },
  // Cross-origin access is set per request in lib/api-security.js.
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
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
