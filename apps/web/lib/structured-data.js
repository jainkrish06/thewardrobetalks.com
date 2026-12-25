import { OPENING_HOURS, SITE_URL } from './site'

// Facts for search engines, written as the text of a <script type="application/ld+json">.
const asText = (data) => JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')

// The address is one free text in the admin. Only the parts found in it are passed on.
function postalAddress(text) {
  const address = String(text || '').replace(/\s*\n\s*/g, ' ').trim()
  if (!address) return undefined
  return {
    '@type': 'PostalAddress',
    streetAddress: address.replace(/,?\s*hyderabad[\s\S]*$/i, '') || address,
    addressLocality: /hyderabad/i.test(address) ? 'Hyderabad' : undefined,
    addressRegion: /telangana/i.test(address) ? 'Telangana' : undefined,
    postalCode: address.match(/\b\d{6}\b/)?.[0],
    addressCountry: 'IN'
  }
}

export function businessDetails(settings, image) {
  const business = {
    '@type': ['LocalBusiness', 'ClothingStore'],
    '@id': `${SITE_URL}/#business`,
    name: 'Wardrobe Talks',
    description: 'Made-to-order bridal lehengas, anarkalis, sherwanis and occasion wear from an atelier in Hyderabad.',
    url: SITE_URL,
    image: image || undefined,
    telephone: settings.whatsappNumber,
    email: settings.inquiryEmail || undefined,
    address: postalAddress(settings.storeAddress),
    hasMap: settings.storeMapsUrl || undefined,
    openingHours: OPENING_HOURS.schema,
    sameAs: [settings.instagramUrl, settings.youtubeUrl, settings.facebookUrl].filter(Boolean)
  }
  const website = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'Wardrobe Talks',
    alternateName: ['WardrobeTalks', 'wardrobetalks.in'],
    url: `${SITE_URL}/`,
    inLanguage: 'en-IN',
    publisher: { '@id': business['@id'] }
  }
  return asText({ '@graph': [business, website] })
}

// `trail` is a list of [name, path] pairs below the home page.
export function breadcrumbs(trail) {
  return asText({
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'], ...trail].map(([name, path], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}`
    }))
  })
}
