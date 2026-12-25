import { JournalView } from '@/components/site/journal'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  title: 'Journal',
  description: 'Stories, craft and styling notes from the Wardrobe Talks atelier.',
  path: '/journal',
})

export default function Page() {
  return <JournalView />
}
