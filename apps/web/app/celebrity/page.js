import { CollectionView } from '@/components/site/collection'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  title: 'Celebrity & Red Carpet Couture',
  description: 'Red carpet gowns, sarees and statement couture from the Wardrobe Talks celebrity edit.',
  path: '/celebrity',
})

export default function Page() {
  return <CollectionView category="Celebrity" title="Celebrity" />
}
