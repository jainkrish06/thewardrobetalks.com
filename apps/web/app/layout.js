import './globals.css'
import { Marcellus, Inter } from 'next/font/google'
import { CatalogProvider } from '@/components/site/catalog'
import { SiteShell } from '@/components/site/shell'
import { getCatalog, productCard } from '@/lib/content'
import { DEFAULT_SETTINGS, OPENING_HOURS, SITE_URL } from '@/lib/site'

// Pages are rebuilt in the background at most every 5 minutes, and straight away
// when something is changed in the admin.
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

function businessDetails(settings) {
  const business = {
    '@type': ['LocalBusiness', 'ClothingStore'],
    '@id': `${SITE_URL}/#business`,
    name: 'Wardrobe Talks',
    url: SITE_URL,
    telephone: settings.whatsappNumber,
    email: settings.inquiryEmail || undefined,
    address: settings.storeAddress?.replace(/\s*\n\s*/g, ' '),
    hasMap: settings.storeMapsUrl || undefined,
    openingHours: OPENING_HOURS.schema,
    sameAs: [settings.instagramUrl, settings.youtubeUrl, settings.facebookUrl].filter(Boolean),
  }
  const website = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'Wardrobe Talks',
    url: SITE_URL,
    inLanguage: 'en-IN',
    publisher: { '@id': business['@id'] },
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [business, website] }).replace(/</g, '\\u003c')
}

export default async function RootLayout({ children }) {
  const catalog = await getCatalog()
  const saved = catalog?.settings || DEFAULT_SETTINGS
  const settings = {
    ...saved,
    storeMapsUrl: saved.storeMapsUrl || DEFAULT_SETTINGS.storeMapsUrl,
    facebookUrl: saved.facebookUrl || DEFAULT_SETTINGS.facebookUrl,
  }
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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: businessDetails(settings) }} />
        <CatalogProvider initial={initial}><SiteShell>{children}</SiteShell></CatalogProvider>
      </body>
    </html>
  )
}
