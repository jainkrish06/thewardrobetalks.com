const isLocal = () => typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)

export const getApiUrl = () => (isLocal()
  ? process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
  : 'https://wardrobe-talks-couture.netlify.app')

export const getSiteUrl = () => (isLocal()
  ? process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  : 'https://wardrobetalks.in')

const MAX_SIDE = 2400 // pixels, plenty for a full-screen photo
const MAX_UPLOAD = 4.4 * 1024 * 1024 // Netlify refuses uploads above about 4.5 MB

// Phone photos are often 5-12 MB, so large ones are made smaller in the browser first.
async function shrinkPhoto(file) {
  if (file.size < 1024 * 1024 || file.type === 'image/gif') return file
  try {
    const photo = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(photo.width, photo.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(photo.width * scale)
    canvas.height = Math.round(photo.height * scale)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff' // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(photo, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file // a format this browser cannot open, such as HEIC in Chrome
  }
}

// Uploads a photo and returns its web address. Throws an Error that can be shown to the user.
export async function uploadImage(file) {
  const photo = await shrinkPhoto(file)
  if (photo.size > MAX_UPLOAD) {
    throw new Error('This photo is too large to upload. Please save it as a JPG under 4 MB and try again.')
  }
  const formData = new FormData()
  formData.append('file', photo)

  let data
  try {
    const res = await fetch(`${getApiUrl()}/api/admin/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('wt_admin_token')}` },
      body: formData
    })
    data = await res.json()
  } catch {
    throw new Error('The photo could not be uploaded. Please check your connection and try again.')
  }
  if (!data.success || !data.data?.url) throw new Error(data.error?.message || 'The photo could not be uploaded.')
  return data.data.url
}
