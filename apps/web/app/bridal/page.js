import { CollectionView } from '@/components/site/collection'
import { JsonLd } from '@/components/site/json-ld'
import { pageMetadata } from '@/lib/page-metadata'
import { breadcrumbs } from '@/lib/structured-data'

export const metadata = pageMetadata({
  title: 'Bridal Lehengas & Blouses in Hyderabad',
  description: 'Hand-embroidered bridal lehengas and blouses with zardozi, gota and dabka work, made to order in Hyderabad.',
  path: '/bridal',
})

export default function Page() {
  return (
    <>
      <JsonLd text={breadcrumbs([['Bridal', '/bridal']])} />
      <CollectionView bridal title="Bridal Lehengas" sub="Hand-embroidered bridal lehengas and blouses, made to order in our Hyderabad atelier."
        about="Our bridal lehengas and blouses are hand-embroidered with zardozi, gota and dabka work." />
    </>
  )
}
