import { sizedImage } from './images'

// Title, description, canonical address and share preview for one page.
export function pageMetadata({ title, description, path, image }) {
  const images = image && /^https?:/.test(image) ? [sizedImage(image, 1200)] : undefined
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: 'Wardrobe Talks', locale: 'en_IN', type: 'website', images },
    twitter: { card: 'summary_large_image', title, description, images }
  }
}
