import { CollectionView } from '@/components/site/collection'
import { JsonLd } from '@/components/site/json-ld'
import { pageMetadata } from '@/lib/page-metadata'
import { breadcrumbs } from '@/lib/structured-data'

export const metadata = pageMetadata({
  title: 'Designer Lehengas & Anarkalis in Hyderabad',
  description: 'Designer lehengas, anarkalis, shararas, silk palazzos and co-ords for women, made to order in Hyderabad.',
  path: '/women',
})

export default function Page() {
  return (
    <>
      <JsonLd text={breadcrumbs([['Women', '/women']])} />
      <CollectionView category="Women" title="Women’s Lehengas & Anarkalis" sub="Lehengas, anarkalis, shararas and co-ords, made to order in our Hyderabad atelier."
        about="We make lehengas, anarkalis, shararas, silk palazzos and co-ords for weddings, festivals and celebrations." />
    </>
  )
}
