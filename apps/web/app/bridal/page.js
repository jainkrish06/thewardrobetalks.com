import { CollectionView } from '@/components/site/collection'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  title: 'Bridal Lehengas & Blouses in Hyderabad',
  description: 'Hand-embroidered bridal lehengas and blouses with zardozi, gota and dabka work, made to order in Hyderabad.',
  path: '/bridal',
})

export default function Page() {
  return <CollectionView bridal title="Bridal Lehengas" sub="Hand-embroidered bridal lehengas and blouses, made to order in our Hyderabad atelier." />
}
