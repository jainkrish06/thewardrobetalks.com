import { CollectionView } from '@/components/site/collection'
import { JsonLd } from '@/components/site/json-ld'
import { pageMetadata } from '@/lib/page-metadata'
import { breadcrumbs } from '@/lib/structured-data'

export const metadata = pageMetadata({
  title: 'Celebrity & Red Carpet Gowns in Hyderabad',
  description: 'Red carpet gowns, sarees and statement couture from the Wardrobe Talks celebrity edit, made to order in Hyderabad.',
  path: '/celebrity',
})

export default function Page() {
  return (
    <>
      <JsonLd text={breadcrumbs([['Celebrity', '/celebrity']])} />
      <CollectionView category="Celebrity" title="Celebrity & Red Carpet Couture" sub="Red carpet gowns, sarees and statement couture from our Hyderabad atelier."
        about="The celebrity edit brings together red carpet gowns, sarees and statement couture." />
    </>
  )
}
