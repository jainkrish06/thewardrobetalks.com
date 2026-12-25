import { CollectionView } from '@/components/site/collection'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  title: 'Women’s Lehengas, Anarkalis & Ethnic Wear',
  description: 'Designer lehengas, anarkalis, shararas, silk palazzos and co-ords for women, made to order in Hyderabad.',
  path: '/women',
})

export default function Page() {
  return <CollectionView category="Women" title="Women" />
}
