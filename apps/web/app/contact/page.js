import { ContactView } from '@/components/site/contact'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  title: 'Contact & Studio Visits in Hyderabad',
  description: 'Book a studio visit in Saroornagar, Hyderabad, or ask about a custom order by WhatsApp, phone or email.',
  path: '/contact',
})

export default function Page() {
  return <ContactView />
}
