import { HomeView } from '@/components/site/home'
import { getCatalog } from '@/lib/content'
import { pageMetadata } from '@/lib/page-metadata'

export async function generateMetadata() {
  const catalog = await getCatalog()
  const title = 'Bridal Lehengas & Designer Couture in Hyderabad | Wardrobe Talks'
  return {
    ...pageMetadata({
      title,
      description: 'Made-to-order bridal lehengas, anarkalis, sherwanis and occasion wear from our Hyderabad atelier. Browse the lookbook and enquire on WhatsApp.',
      path: '/',
      image: catalog?.hero[0]?.image,
    }),
    title: { absolute: title },
  }
}

export default function Page() {
  return <HomeView />
}
