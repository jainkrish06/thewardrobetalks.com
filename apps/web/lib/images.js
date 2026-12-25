import { SHARED_API } from './site'

export const IMAGE_WIDTHS = [384, 640, 828, 1200, 1920]

// Our own uploads, as opposed to stock photos linked from other sites.
export const isOwnPhoto = (src) => /^(\/api\/media\/|https:\/\/res\.cloudinary\.com\/)/.test(src || '')

// Returns the address of a copy of the image that is at most `width` pixels wide.
// Addresses from hosts we do not know are returned unchanged.
export function sizedImage(src, width) {
  if (!src) return ''

  if (src.startsWith('/api/media/')) {
    return process.env.NEXT_PUBLIC_ON_NETLIFY || SHARED_API
      ? `${SHARED_API}/.netlify/images?url=${encodeURIComponent(src)}&w=${width}&q=75`
      : src
  }

  let url
  try {
    url = new URL(src)
  } catch {
    return src
  }

  if (url.hostname === 'images.unsplash.com') {
    url.searchParams.set('w', width)
    url.searchParams.set('q', width > 1200 ? '50' : '65')
    url.searchParams.set('auto', 'format')
    url.searchParams.set('fit', 'max')
    return url.toString()
  }
  if (url.hostname === 'images.pexels.com') {
    url.searchParams.set('auto', 'compress')
    url.searchParams.set('cs', 'tinysrgb')
    url.searchParams.set('w', width)
    return url.toString()
  }
  if (url.hostname === 'res.cloudinary.com') {
    // Only untouched uploads (".../image/upload/v123/...") get a size added.
    return src.replace(/\/image\/upload\/(v\d+\/)/, `/image/upload/f_auto,q_auto,c_limit,w_${width}/$1`)
  }
  return src
}

export function imageSrcSet(src) {
  if (!src || sizedImage(src, IMAGE_WIDTHS[0]) === src) return undefined
  return IMAGE_WIDTHS.map((w) => `${sizedImage(src, w)} ${w}w`).join(', ')
}
