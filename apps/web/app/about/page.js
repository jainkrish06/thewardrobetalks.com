import { AboutView } from '@/components/site/about'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  title: 'About Our Hyderabad Atelier',
  description: 'Meet the designer, the karigars and the Hyderabad studio behind Wardrobe Talks.',
  path: '/about',
})

export default function Page() {
  return <AboutView />
}
