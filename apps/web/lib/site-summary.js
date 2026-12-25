import { getCatalog } from './content'
import { blogPath, byDisplayOrder, productPath } from './paths'
import { DEFAULT_SETTINGS, OPENING_HOURS, SITE_URL } from './site'

const PAGES = [
  ['/bridal', 'Bridal', 'hand-embroidered bridal lehengas and blouses'],
  ['/women', 'Women', 'lehengas, anarkalis, shararas, silk palazzos and co-ords'],
  ['/men', 'Men', 'sherwanis and bandhgalas for grooms and wedding guests'],
  ['/celebrity', 'Celebrity', 'red carpet gowns, sarees and statement couture'],
  ['/about', 'About the atelier', 'the designer, the karigars and the Hyderabad studio'],
  ['/contact', 'Contact', 'studio visits, WhatsApp, phone, email and the enquiry form']
]

// Titles are typed in the admin, so anything that would break a Markdown link is taken out.
const plain = (text) => String(text || '').replace(/[[\]<>`\\]/g, '').replace(/\s+/g, ' ').trim()
const link = (path, title, note) => `- [${plain(title)}](${SITE_URL}${path})${note ? `: ${plain(note)}` : ''}`

// The whole site on one page in Markdown, for AI assistants. Served at /llms.txt.
export async function siteSummary() {
  const catalog = await getCatalog()
  const { products = [], blogs = [], settings = DEFAULT_SETTINGS } = catalog || {}
  const designs = [...products].sort(byDisplayOrder)
  return [
    '# Wardrobe Talks',
    '',
    '> Made-to-order bridal lehengas, anarkalis, sherwanis and occasion wear from an atelier in Hyderabad, India.',
    '',
    'Every piece is made to order, with standard delivery in 6–10 weeks. Prices are not listed on the website; ask on WhatsApp, by phone or by email.',
    '',
    '## Pages',
    '',
    ...PAGES.map(([path, title, note]) => link(path, title, note)),
    ...(designs.length ? ['', '## Designs', '', ...designs.map((p) => link(productPath(p), p.title, [p.subcategory || p.category, p.fabric].filter(Boolean).join(', ')))] : []),
    ...(blogs.length ? ['', '## Journal', '', ...blogs.map((b) => link(blogPath(b), b.title, b.excerpt))] : []),
    '',
    '## Contact',
    '',
    `- WhatsApp and phone: ${plain(settings.whatsappNumber)}`,
    ...(settings.inquiryEmail ? [`- Email: ${plain(settings.inquiryEmail)}`] : []),
    `- Studio: ${plain(settings.storeAddress)}`,
    `- Hours: ${OPENING_HOURS.text}`,
    ''
  ].join('\n')
}
