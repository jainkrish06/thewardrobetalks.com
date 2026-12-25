import './globals.css'
import { Marcellus, Inter } from 'next/font/google'
import { CatalogProvider } from '@/components/site/catalog'
import { JsonLd } from '@/components/site/json-ld'
import { SiteShell } from '@/components/site/shell'
import { getCatalog, productCard } from '@/lib/content'
import { isOwnPhoto } from '@/lib/images'
import { DEFAULT_SETTINGS, SITE_URL } from '@/lib/site'
import { businessDetails } from '@/lib/structured-data'

// Pages are rebuilt in the background at most every 5 minutes, and straight away
// when something is changed in the admin (see lib/refresh.js).
export const revalidate = 300

const marcellus = Marcellus({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-serif',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
})

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Bridal Lehengas & Designer Couture in Hyderabad | Wardrobe Talks',
    template: '%s | Wardrobe Talks',
  },
  description: 'Made-to-order bridal lehengas, anarkalis, sherwanis and occasion wear from our Hyderabad atelier. Browse the lookbook and enquire on WhatsApp.',
}

// Colours the browser bar on phones to match the page.
export const viewport = { themeColor: '#121212' }

export default async function RootLayout({ children }) {
  const catalog = await getCatalog()
  const saved = catalog?.settings || DEFAULT_SETTINGS
  const settings = {
    ...saved,
    storeMapsUrl: saved.storeMapsUrl || DEFAULT_SETTINGS.storeMapsUrl,
    facebookUrl: saved.facebookUrl || DEFAULT_SETTINGS.facebookUrl,
  }
  const photo = catalog?.products.flatMap((p) => p.images || []).find((src) => isOwnPhoto(src) && /^https:/.test(src))
  const initial = catalog && {
    hero: catalog.hero,
    gallery: catalog.gallery,
    settings,
    products: catalog.products.map(productCard),
    blogs: catalog.blogs.map(({ id, slug, title, cover, excerpt }) => ({ id, slug, title, cover, excerpt })),
  }
  return (
    <html lang="en" className={`${marcellus.variable} ${inter.variable}`}>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="preconnect" href="https://res.cloudinary.com" />
      </head>
      <body className="font-sans bg-[#121212] text-[#F5F1E8] antialiased">
        <JsonLd text={businessDetails(settings, photo)} />
        <CatalogProvider initial={initial}><SiteShell>{children}</SiteShell></CatalogProvider>
      </body>
    </html>
  )
}
