import { CollectionView } from '@/components/site/collection'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  title: 'Men’s Sherwanis & Bandhgalas',
  description: 'Hand-finished sherwanis and bandhgalas for grooms and wedding guests, made to order in Hyderabad.',
  path: '/men',
})

export default function Page() {
  return <CollectionView category="Men" title="Men" />
}
