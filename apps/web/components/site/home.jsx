'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { imageSrcSet, sizedImage } from '@/lib/images'
import { byDisplayOrder, productPath, targetPath } from '@/lib/paths'
import { InstagramLogo } from './brand-icons'
import { useCatalog } from './catalog'
import { normalizeUrl, Photo, ProductCard, reveal, SectionTitle } from './ui'

const HERO_IMG = 'https://images.unsplash.com/photo-1629118477133-b8b1499f2b8a'
const BRIDAL_IMG = 'https://images.unsplash.com/photo-1610047614301-13c63f00c032'

function HeroSlider({ slides, settings }) {
  const [idx, setIdx] = useState(0)
  const list = slides.length > 0 ? slides : [{
    id: 'default', image: HERO_IMG, kicker: 'Wardrobe Talks', title: settings.heroHeadline || 'Couture, Quietly Spoken.', subtitle: settings.heroSubtext, ctaLabel: 'Explore', ctaTarget: 'women'
  }]
  const len = list.length
  const position = idx % len
  const current = list[position]
  const nextImage = list[(position + 1) % len].image

  useEffect(() => {
    if (len <= 1) return
    const t = setTimeout(() => setIdx((i) => (i + 1) % len), 6000)
    return () => clearTimeout(t)
  }, [len, idx])

  // Fetch the next slide's picture shortly before it is needed.
  useEffect(() => {
    if (len <= 1) return
    const t = setTimeout(() => {
      const img = new window.Image()
      img.sizes = '100vw'
      img.srcset = imageSrcSet(nextImage) || ''
      img.src = sizedImage(nextImage, 1200)
    }, 2500)
    return () => clearTimeout(t)
  }, [len, nextImage])

  const go = (n) => setIdx((n + len) % len)
  const arrow = 'absolute top-1/2 -translate-y-1/2 z-20 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center border border-white/40 text-white hover:bg-[#C6A972] hover:text-[#121212] hover:border-[#C6A972] transition'

  return (
    <section className="relative h-screen w-full overflow-hidden">
      {/* initial={false}: the first slide shows at once instead of fading in after the page loads. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={current.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2, ease: 'easeInOut' }} className="absolute inset-0">
          <Photo src={current.image} alt={current.title} sizes="100vw" priority />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/75" />
        </motion.div>
      </AnimatePresence>

      <div className="relative h-full flex flex-col items-center justify-center text-center text-white px-6 z-10">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${current.id}-text`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.9, delay: 0.2 }} className="max-w-5xl px-8 md:px-10">
            {current.kicker && <p className="uppercase tracking-luxury text-xs text-[#C6A972] mb-5">{current.kicker}</p>}
            <h2 className="font-serif text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-light leading-[1.05]">{current.title}</h2>
            {current.subtitle && <p className="mt-6 font-serif italic text-base md:text-lg text-white/85 max-w-xl mx-auto">{current.subtitle}</p>}
            {current.ctaLabel && (
              <div className="mt-9">
                <Link href={targetPath(current.ctaTarget)} className="inline-block px-8 py-3.5 bg-[#C6A972] text-[#121212] text-xs uppercase tracking-luxury hover:bg-[#D8C4A0] transition">{current.ctaLabel}</Link>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {len > 1 && (
        <>
          <button onClick={() => go(position - 1)} aria-label="Previous slide" className={`${arrow} left-3 md:left-6`}><ChevronLeft size={18} /></button>
          <button onClick={() => go(position + 1)} aria-label="Next slide" className={`${arrow} right-3 md:right-6`}><ChevronRight size={18} /></button>
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex gap-2">
            {list.map((s, i) => (
              <button key={s.id} onClick={() => setIdx(i)} aria-label={`Go to slide ${i + 1}`} className={`h-[2px] transition-all ${i === position ? 'w-10 bg-[#C6A972]' : 'w-6 bg-white/40 hover:bg-white/70'}`} />
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function DailyAtelier({ gallery, settings }) {
  const [start, setStart] = useState(0)
  const perPage = 3
  const total = gallery.length
  if (total === 0) return null

  const canPrev = start > 0
  const canNext = start + perPage < total
  const linkFor = (g) => normalizeUrl(g.link) || normalizeUrl(settings.instagramUrl) || '/contact'
  const altFor = (g) => g.alt || g.caption || 'Behind the scenes at the Wardrobe Talks atelier'
  const control = (enabled) => `w-11 h-11 rounded-full border flex items-center justify-center transition-all duration-300 ${enabled ? 'border-[#C6A972]/40 text-[#C6A972] hover:bg-[#C6A972] hover:text-[#121212]' : 'border-white/10 text-white/20 cursor-not-allowed'}`

  return (
    <section className="py-24 md:py-32 px-6 max-w-[1400px] mx-auto">
      <SectionTitle kicker="@wardrobe.talks" title="The Daily Atelier" sub="A peek into the workshop." />

      {/* Desktop: three tall cards at a time */}
      <div className="hidden md:block max-w-[1280px] mx-auto">
        <div className="grid grid-cols-3 gap-8 lg:gap-12">
          {gallery.slice(start, start + perPage).map((g, i) => (
            <motion.a key={g.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: i * 0.1 }}
              href={linkFor(g)} target="_blank" rel="noopener noreferrer"
              className="block relative aspect-[9/16] w-full rounded-sm overflow-hidden group border border-white/10 hover:border-[#C6A972]/40 shadow-2xl transition-all duration-500">
              <Photo src={g.image} alt={altFor(g)} sizes="(min-width: 1280px) 400px, 33vw" className="w-full h-full object-cover transform scale-100 group-hover:scale-[1.04] transition-transform duration-500 ease-out" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent group-hover:bg-black/35 transition-colors duration-500 flex items-center justify-center">
                <InstagramLogo size={44} className="drop-shadow-lg group-hover:scale-110 transition-transform duration-500" />
              </div>
            </motion.a>
          ))}
        </div>
        {total > perPage && (
          <div className="flex items-center justify-center gap-4 mt-12">
            <button onClick={() => setStart(start - 1)} disabled={!canPrev} aria-label="Previous Reels" className={control(canPrev)}><ChevronLeft size={18} /></button>
            <span className="text-xs uppercase tracking-luxury text-[#A8A8A8]">{start + 1} – {Math.min(start + perPage, total)} / {total}</span>
            <button onClick={() => setStart(start + 1)} disabled={!canNext} aria-label="Next Reels" className={control(canNext)}><ChevronRight size={18} /></button>
          </div>
        )}
      </div>

      {/* Mobile: swipe sideways, with the next card peeking in */}
      <div className="md:hidden flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-4 -mx-6 px-6">
        {gallery.map((g) => (
          <a key={g.id} href={linkFor(g)} target="_blank" rel="noopener noreferrer"
            className="snap-center shrink-0 w-[82vw] max-w-[320px] aspect-[9/16] relative rounded-sm overflow-hidden group border border-white/10 active:scale-[0.98] transition-transform duration-300">
            <Photo src={g.image} alt={altFor(g)} sizes="320px" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent flex items-center justify-center">
              <InstagramLogo size={40} className="drop-shadow-lg" />
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}

export function HomeView() {
  const { products, gallery, settings, hero, loading } = useCatalog()
  const featured = products.filter((p) => p.featured).sort(byDisplayOrder)
  const latest = products.slice(0, 8) // already newest first
  const bridal = products.filter((p) => p.subcategory?.toLowerCase().includes('bridal'))
  const celebrity = products.filter((p) => p.category === 'Celebrity')
  const waiting = loading && <p className="text-center font-serif italic text-[#A8A8A8]">Loading the collection…</p>

  return (
    <div>
      <HeroSlider slides={hero} settings={settings} />

      <section className="pt-24 px-6 max-w-3xl mx-auto text-center">
        <motion.p {...reveal(12, 0.5, 0.1)} className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-3">The Hyderabad Atelier</motion.p>
        <motion.h1 {...reveal(20, 0.8, 0.2)} className="font-serif text-3xl md:text-4xl font-light leading-tight text-[#F5F1E8]">Bridal Lehengas &amp; Designer Couture in Hyderabad</motion.h1>
        <motion.p {...reveal(15, 0.7, 0.3)} className="mt-5 text-[#A8A8A8] leading-relaxed">
          Made-to-order <Link href="/bridal" className="text-[#C6A972] hover:underline">bridal lehengas</Link>, anarkalis, <Link href="/men" className="text-[#C6A972] hover:underline">sherwanis</Link> and occasion wear. <Link href="/contact" className="text-[#C6A972] hover:underline">Visit our Saroornagar studio</Link> by appointment.
        </motion.p>
      </section>

      <section className="py-24 px-6 max-w-[1400px] mx-auto">
        <SectionTitle kicker="The Signature Edit" title="Featured Collections" sub="A curated set of pieces close to the house's heart this season." />
        {waiting}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
          {featured.slice(0, 8).map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
        </div>
      </section>

      <section className="py-24 px-6 bg-[#1C1C1C]">
        <div className="max-w-[1400px] mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div className="zoom-img aspect-[4/5]"><Photo src={BRIDAL_IMG} alt="Bride in an embroidered bridal lehenga" sizes="(min-width: 1024px) 50vw, 100vw" /></div>
          <motion.div {...reveal(30, 0.8, 0, '-50px')}>
            <motion.p {...reveal(12, 0.5, 0.1)} className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-3">The Bridal Edit</motion.p>
            <motion.h2 {...reveal(20, 0.8, 0.2)} className="font-serif text-4xl md:text-5xl font-light leading-tight text-[#F5F1E8]">For the bride who wears<br /><em className="text-[#C6A972]">a story.</em></motion.h2>
            <motion.p {...reveal(15, 0.7, 0.3)} className="mt-6 text-[#A8A8A8] leading-relaxed max-w-md">
              Every bridal piece is hand-embroidered in our atelier over months. Zardozi, gota, dabka — heirloom techniques shaped for the modern woman.
            </motion.p>
            <Link href="/bridal" className="mt-8 inline-flex items-center gap-2 text-xs uppercase tracking-luxury text-[#C6A972] hover:gap-4 transition-all">View The Bridal Edit <ChevronRight size={14} /></Link>
            <div className="mt-10 grid grid-cols-3 gap-3">
              {bridal.slice(0, 3).map((p) => (
                <Link key={p.id} href={productPath(p)} className="zoom-img aspect-square"><Photo src={p.images?.[0]} alt={p.title} sizes="(min-width: 1024px) 220px, 33vw" /></Link>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-24 px-6 max-w-[1400px] mx-auto">
        <SectionTitle kicker="New In" title="Latest Arrivals" sub="Just off our karigars' tables." />
        {waiting}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-12">
          {latest.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
        </div>
      </section>

      <section className="py-24 px-6 bg-[#1C1C1C] text-white">
        <div className="max-w-[1400px] mx-auto">
          <SectionTitle kicker="As Seen On" title="The Celebrity Edit" sub="Worn on the red carpet, on the silver screen, and into the spotlight." />
          <div className="grid md:grid-cols-2 gap-8">
            {celebrity.slice(0, 2).map((p, i) => (
              <Link key={p.id} href={productPath(p)} className="zoom-img relative aspect-[4/5] group text-left block">
                <Photo src={p.images?.[0]} alt={p.title} sizes="(min-width: 768px) 50vw, 100vw" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <motion.div {...reveal(20, 0.6, i * 0.15)} className="absolute bottom-0 left-0 right-0 p-8">
                  <p className="text-[10px] uppercase tracking-luxury text-[#D8C4A0]">{p.subcategory}</p>
                  <h3 className="font-serif text-3xl mt-2">{p.title}</h3>
                </motion.div>
              </Link>
            ))}
          </div>
          <div className="text-center mt-12">
            <Link href="/celebrity" className="text-xs uppercase tracking-luxury text-[#D8C4A0] hover:text-white transition">View Celebrity Archive →</Link>
          </div>
        </div>
      </section>

      <DailyAtelier gallery={gallery} settings={settings} />
    </div>
  )
}
