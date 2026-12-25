import { CollectionView } from '@/components/site/collection'
import { JsonLd } from '@/components/site/json-ld'
import { pageMetadata } from '@/lib/page-metadata'
import { breadcrumbs } from '@/lib/structured-data'

export const metadata = pageMetadata({
  title: 'Designer Sherwanis & Bandhgalas in Hyderabad',
  description: 'Hand-finished sherwanis and bandhgalas for grooms and wedding guests, made to order in Hyderabad.',
  path: '/men',
})

export default function Page() {
  return (
    <>
      <JsonLd text={breadcrumbs([['Men', '/men']])} />
      <CollectionView category="Men" title="Men’s Sherwanis & Bandhgalas" sub="Hand-finished sherwanis and bandhgalas for grooms and wedding guests."
        about="Our sherwanis and bandhgalas are hand-finished for grooms and wedding guests." />
    </>
  )
}
