import Link from 'next/link'

export const metadata = { title: 'Page not found', robots: { index: false } }

export default function NotFound() {
  return (
    <div className="pt-48 pb-32 px-6 text-center">
      <h1 className="font-serif text-4xl md:text-5xl font-light">This piece isn’t on the rack.</h1>
      <p className="mt-5 text-[#A8A8A8]">The page may have moved, or the design is no longer available.</p>
      <Link href="/women" className="mt-9 inline-block px-8 py-3.5 bg-[#C6A972] text-[#121212] text-xs uppercase tracking-luxury hover:bg-[#D8C4A0] transition">Browse the collection</Link>
    </div>
  )
}
