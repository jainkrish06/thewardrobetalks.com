import { JournalView } from '@/components/site/journal'
import { getCatalog } from '@/lib/content'
import { pageMetadata } from '@/lib/page-metadata'

// Kept out of search results until there is a story to read.
export async function generateMetadata() {
  const catalog = await getCatalog()
  return {
    ...pageMetadata({
      title: 'Journal',
      description: 'Stories, craft and styling notes from the Wardrobe Talks atelier.',
      path: '/journal',
    }),
    ...(catalog && !catalog.blogs.length ? { robots: { index: false } } : {}),
  }
}

export default function Page() {
  return <JournalView />
}
