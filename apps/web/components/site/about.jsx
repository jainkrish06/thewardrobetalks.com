'use client'

import { motion } from 'framer-motion'
import { MapLogo, WhatsAppLogo } from './brand-icons'
import { useCatalog } from './catalog'
import { normalizeUrl, Photo, reveal, SectionTitle, SocialIcons } from './ui'

const DESIGNER_IMG = 'https://images.unsplash.com/photo-1613909671501-f9678ffc1d33'
const WORKSHOP_IMGS = [
  'https://images.pexels.com/photos/9850415/pexels-photo-9850415.jpeg',
  'https://images.pexels.com/photos/7763068/pexels-photo-7763068.jpeg'
]
// Charminar by Sunny on Unsplash: https://unsplash.com/photos/LDYbI5R6vaM
const STUDIO_IMG = 'https://images.unsplash.com/photo-1741545979534-02f59c742730'

const TIMELINE = [
  ['2014', 'Founded in a 400 sq ft studio'],
  ['2017', 'Dressed our first Bollywood A-lister'],
  ['2019', 'Opened the flagship atelier'],
  ['2022', 'First international showcase, Dubai'],
  ['2024', 'Launched the Celebrity Edit'],
  ['2025', 'Ten years of slow couture']
]

export function AboutView() {
  const { settings } = useCatalog()
  return (
    <div className="pt-32 pb-24">
      <motion.section {...reveal(30, 0.8, 0, '-50px')} className="max-w-3xl mx-auto px-6 text-center mb-20">
        <motion.p {...reveal(12, 0.5, 0.1)} className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-4">The House</motion.p>
        <motion.h1 {...reveal(20, 0.8, 0.2)} className="font-serif text-4xl md:text-6xl font-light">A Quiet Devotion<br />to Craft.</motion.h1>
        <motion.p {...reveal(15, 0.7, 0.3)} className="mt-8 font-serif italic text-base md:text-lg text-[#A8A8A8] leading-relaxed">Founded in 2014 in a small studio. A single vision — to bring back the slow poetry of Indian couture.</motion.p>
      </motion.section>

      <section className="max-w-[1200px] mx-auto px-6 grid lg:grid-cols-2 gap-14 items-center mb-24">
        <div className="zoom-img aspect-[4/5]"><Photo src={DESIGNER_IMG} alt="Designer at work in the atelier" sizes="(min-width: 1024px) 580px, 100vw" /></div>
        <motion.div {...reveal(30, 0.8, 0, '-50px')}>
          <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-3">Meet the Designer</p>
          <h2 className="font-serif text-4xl font-light">Aanya Kapoor</h2>
          <p className="mt-6 text-[#D8C4A0] leading-relaxed">NIFT alumna. Trained under master karigars in Lucknow and Banaras. Dressed brides across four continents and the red carpet at Cannes.</p>
          <p className="mt-4 font-serif italic text-[#F5F1E8] leading-relaxed">&ldquo;Couture should feel like an heirloom from the moment you wear it.&rdquo;</p>
        </motion.div>
      </section>

      <section className="bg-[#1C1C1C] py-20 px-6">
        <div className="max-w-[1200px] mx-auto grid md:grid-cols-2 gap-12">
          <motion.div {...reveal(25, 0.7)}>
            <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-3">Our Vision</p>
            <h2 className="font-serif text-2xl md:text-3xl font-light">Heirloom luxury, accessible to a new generation.</h2>
          </motion.div>
          <motion.div {...reveal(25, 0.7, 0.15)}>
            <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-3">Our Mission</p>
            <p className="font-serif text-lg md:text-xl italic leading-relaxed text-[#D8C4A0]">To protect the karigars who carry centuries of textile knowledge — and translate their craft into pieces future generations will inherit.</p>
          </motion.div>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-6 py-20">
        <SectionTitle kicker="Inside the Atelier" title="The Workshop" />
        <div className="grid md:grid-cols-2 gap-6">
          {WORKSHOP_IMGS.map((src) => (
            <div key={src} className="zoom-img aspect-[4/3]"><Photo src={src} alt="Hand embroidery and tailoring in the workshop" sizes="(min-width: 768px) 580px, 100vw" /></div>
          ))}
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-6 py-16 grid md:grid-cols-2 gap-10 items-center bg-[#1C1C1C] mt-10">
        <motion.div {...reveal(30, 0.8)} className="p-8 md:p-10">
          <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-3">Visit the Atelier</p>
          <h2 className="font-serif text-3xl md:text-4xl font-light mb-5">Studio Location</h2>
          <p className="flex items-start gap-3 text-[#F5F1E8] leading-relaxed"><MapLogo size={22} className="mt-0.5 shrink-0" /><span>{settings.storeAddress}</span></p>
          <p className="mt-4 text-sm text-[#A8A8A8]">Mon – Sat · 11am – 7pm · By appointment</p>
          <a href={normalizeUrl(settings.storeMapsUrl)} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 border border-[#C6A972] text-[#C6A972] hover:bg-[#C6A972] hover:text-[#121212] px-6 py-3 text-xs uppercase tracking-luxury transition"><MapLogo size={18} /> Open in Google Maps</a>
        </motion.div>
        <a href={normalizeUrl(settings.storeMapsUrl)} target="_blank" rel="noopener noreferrer" className="block aspect-[4/3] bg-[#0a0a0a] relative overflow-hidden group">
          <Photo src={STUDIO_IMG} alt="Charminar, Hyderabad" sizes="(min-width: 768px) 560px, 100vw" className="w-full h-full object-cover object-[center_30%] opacity-60 group-hover:opacity-80 transition" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-[#F5F1E8]">
              <MapLogo size={44} className="drop-shadow-lg" />
              <span className="text-xs uppercase tracking-luxury">View on Maps</span>
            </div>
          </div>
        </a>
      </section>

      <motion.section {...reveal(30, 0.8)} className="max-w-3xl mx-auto px-6 py-20 text-center">
        <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-4">Stay Close</p>
        <h2 className="font-serif text-3xl md:text-4xl font-light mb-8">Follow the Atelier</h2>
        <div className="flex justify-center"><SocialIcons settings={settings} size={38} /></div>
        {settings.whatsappCommunity && (
          <a href={normalizeUrl(settings.whatsappCommunity)} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#1ebe57] text-white px-6 py-3 text-xs uppercase tracking-luxury transition"><WhatsAppLogo size={16} /> Join our WhatsApp Community</a>
        )}
      </motion.section>

      <section className="max-w-3xl mx-auto px-6 py-16">
        <SectionTitle kicker="The Story So Far" title="Our Timeline" />
        <div className="space-y-6">
          {TIMELINE.map(([year, event], i) => (
            <motion.div key={year} {...reveal(20, 0.6, i * 0.08)} className="flex gap-6 md:gap-8 border-b border-[#C6A972]/20 pb-5">
              <span className="font-serif text-2xl md:text-3xl text-[#C6A972] w-20 md:w-24 shrink-0">{year}</span>
              <span className="text-[#D8C4A0] pt-1.5 md:pt-2 text-sm md:text-base">{event}</span>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  )
}
