// Facts about the business that pages fall back to when the admin settings are
// empty or the database cannot be reached.
export const SITE_URL = 'https://wardrobetalks.in'
export const ADMIN_URL = process.env.NODE_ENV === 'production'
  ? 'https://admin.wardrobetalks.in'
  : process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001'

// Set only where the website runs without its own database, such as on Hostinger. Content and
// enquiries then go through the API project at this address (no trailing slash).
export const SHARED_API = process.env.NEXT_PUBLIC_SHARED_API || ''

export const OPENING_HOURS = { schema: 'Mo-Sa 11:00-19:00', text: 'Monday to Saturday, 11am to 7pm, by appointment' }

export const DEFAULT_SETTINGS = {
  whatsappNumber: '+919885525611',
  whatsappCommunity: 'https://chat.whatsapp.com/KwfqIRFfq9TIR3O657M0EZ',
  instagramUrl: 'https://www.instagram.com/wardrobe.talks',
  facebookUrl: 'https://www.facebook.com/people/Wardrobe-Talks/100063999637416/',
  youtubeUrl: 'https://www.youtube.com/@wardrobetalks',
  inquiryEmail: 'hello@wardrobetalks.in',
  storeAddress: 'Second Floor, 10-1-92/3/56B, Road number 19, Saroornagar, Hyderabad, Telangana 500035',
  storeMapsUrl: 'https://maps.app.goo.gl/JoQRozSA7EnnTY2j9',
  brandTagline: 'Where threads tell stories.',
  heroHeadline: 'Couture, Quietly Spoken.',
  heroSubtext: 'A Hyderabad atelier crafting heirloom Indian wear.'
}
