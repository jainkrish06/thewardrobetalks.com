'use client'

import { useState } from 'react'
import Link from 'next/link'
import { byDisplayOrder } from '@/lib/paths'
import { useCatalog } from './catalog'
import { PageTitle, ProductCard, SectionTitle } from './ui'

const WOMEN_SUBCATS = ['Bridal Edit', 'Bridal Blouse', 'Bridal Lehenga', 'Casual Lehenga', 'Anarkali', 'Silk Palazzo', 'Co-ords', 'Ethnic Wear', 'Sharara & Kurta']

// Shows one category, or every bridal piece when `bridal` is set. `about` is the text below the pieces.
export function CollectionView({ category, bridal = false, title, sub: intro, about }) {
  const { products, loading } = useCatalog()
  const [sub, setSub] = useState('All')

  const inCollection = products
    .filter((p) => (bridal ? p.subcategory?.toLowerCase().includes('bridal') : p.category === category))
    .sort(byDisplayOrder)
  const found = [...new Set(inCollection.map((p) => p.subcategory).filter(Boolean))]
  const subs = ['All', ...(category === 'Women' ? [...new Set([...WOMEN_SUBCATS, ...found])] : found)]
  const items = sub === 'All' ? inCollection : inCollection.filter((p) => p.subcategory === sub)

  return (
    <div className="pt-32 pb-24 px-6 max-w-[1400px] mx-auto">
      <PageTitle kicker="The Collection" title={title} sub={intro} />
      {subs.length > 2 && (
        <div className="flex flex-wrap justify-center gap-2 mb-14">
          {subs.map((s) => (
            <button key={s} onClick={() => setSub(s)} aria-pressed={sub === s} className={`px-5 py-2 text-[11px] uppercase tracking-luxury transition border ${sub === s ? 'bg-[#C6A972] text-[#121212] border-[#C6A972]' : 'text-[#F5F1E8] border-[#C6A972]/25 hover:border-[#C6A972] hover:text-[#C6A972]'}`}>{s}</button>
          ))}
        </div>
      )}
      {items.length === 0 ? (
        <p className="text-center font-serif italic text-[#A8A8A8] py-20">{loading ? 'Loading the collection…' : 'New pieces coming soon to this edit.'}</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
          {items.map((p, i) => <ProductCard key={p.id} p={p} index={i} heading="h2" eager={i < 4} />)}
        </div>
      )}
      {about && (
        <section className="mt-24 max-w-2xl mx-auto text-center">
          <SectionTitle title="Made to Order in Hyderabad" />
          <p className="text-[#A8A8A8] leading-relaxed">
            {about} Every piece is made to order, with standard delivery in 6–10 weeks. <Link href="/contact" className="text-[#C6A972] hover:underline">Visit our Saroornagar studio</Link> by appointment, Monday to Saturday, or enquire on WhatsApp.
          </p>
        </section>
      )}
    </div>
  )
}
