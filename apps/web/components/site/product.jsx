'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { targetPath } from '@/lib/paths'
import { EmailLogo, WhatsAppLogo } from './brand-icons'
import { useCatalog } from './catalog'
import { useInquiry } from './use-inquiry'
import { Photo, ProductCard, SectionTitle, whatsappLink } from './ui'

const inputClass = 'w-full px-4 py-3 bg-[#1C1C1C] border border-[#C6A972]/20 focus:border-[#C6A972] outline-none text-sm'

function Detail({ k, v, italic }) {
  if (!v) return null
  return (
    <div className="flex gap-6">
      <span className="uppercase tracking-luxury text-[10px] text-[#A8A8A8] w-32 shrink-0 pt-1">{k}</span>
      <span className={`text-sm text-[#F5F1E8] ${italic ? 'font-serif italic' : ''}`}>{v}</span>
    </div>
  )
}

function EnquiryPopup({ product, onClose }) {
  const { field, submit, status, error } = useInquiry(`Hello, I am interested in "${product.title}". Could you share more details?`)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  useEffect(() => {
    if (status !== 'sent') return
    const t = setTimeout(onClose, 2500)
    return () => clearTimeout(t)
  }, [status, onClose])

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={`Enquire about ${product.title}`} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
        className="bg-[#121212] max-w-md w-full max-h-[90vh] overflow-y-auto p-8 relative" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4"><X size={20} /></button>
        {status === 'sent' ? (
          <div className="text-center py-8" role="status">
            <p className="font-serif text-3xl text-[#C6A972]">Thank you.</p>
            <p className="mt-3 text-sm text-[#A8A8A8] font-serif italic">We will reach out within 24 hours.</p>
          </div>
        ) : (
          <>
            <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0]">Private Enquiry</p>
            <h2 className="font-serif text-2xl mt-2">{product.title}</h2>
            <form onSubmit={(e) => submit(e, { productId: product.id, productTitle: product.title })} className="mt-6 space-y-3">
              <input required maxLength={120} autoComplete="name" aria-label="Your name" placeholder="Your name" {...field('name')} className={inputClass} />
              <input required maxLength={200} type="email" autoComplete="email" aria-label="Email" placeholder="Email" {...field('email')} className={inputClass} />
              <input maxLength={40} type="tel" autoComplete="tel" aria-label="Phone (optional)" placeholder="Phone (optional)" {...field('phone')} className={inputClass} />
              <textarea required maxLength={5000} rows={4} aria-label="Message" {...field('message')} className={inputClass} />
              {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
              <button type="submit" disabled={status === 'sending'} className="w-full bg-[#C6A972] hover:bg-[#D8C4A0] disabled:opacity-60 text-[#121212] py-3.5 text-xs uppercase tracking-luxury transition">{status === 'sending' ? 'Sending…' : 'Send Enquiry'}</button>
            </form>
          </>
        )}
      </motion.div>
    </motion.div>
  )
}

export function ProductView({ product, related }) {
  const { settings } = useCatalog()
  const [idx, setIdx] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [close] = useState(() => () => setShowForm(false))
  const images = product.images || []
  const arrow = 'absolute top-1/2 -translate-y-1/2 bg-[#1C1C1C]/80 hover:bg-[#1C1C1C] p-2'

  return (
    <div className="pt-28 pb-24 px-6 max-w-[1400px] mx-auto">
      <Link href={targetPath(product.category)} className="inline-block text-xs uppercase tracking-luxury text-[#A8A8A8] hover:text-[#C6A972] mb-8">← Back to Collection</Link>

      <div className="grid lg:grid-cols-2 gap-12">
        <div>
          <div className="relative aspect-[4/5] bg-[#1C1C1C] overflow-hidden">
            <Photo src={images[idx]} alt={product.title} sizes="(min-width: 1024px) 50vw, 100vw" priority />
            {images.length > 1 && (
              <>
                <button onClick={() => setIdx((idx - 1 + images.length) % images.length)} aria-label="Previous photo" className={`${arrow} left-3`}><ChevronLeft size={18} /></button>
                <button onClick={() => setIdx((idx + 1) % images.length)} aria-label="Next photo" className={`${arrow} right-3`}><ChevronRight size={18} /></button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {images.map((src, i) => (
                <button key={i} onClick={() => setIdx(i)} aria-label={`Show photo ${i + 1}`} className={`aspect-square border-2 ${idx === i ? 'border-[#C6A972]' : 'border-transparent'}`}><Photo src={src} sizes="130px" /></button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:pl-8 lg:sticky lg:top-28 self-start">
          <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0]">{[product.category, product.subcategory].filter(Boolean).join(' · ')}</p>
          <h1 className="font-serif text-4xl md:text-5xl font-light mt-3">{product.title}</h1>
          <p className="mt-6 text-[#D8C4A0] leading-relaxed">{product.description}</p>
          <div className="mt-8 space-y-3 border-t border-b border-[#C6A972]/20 py-6">
            <Detail k="Fabric" v={product.fabric} />
            <Detail k="Occasion" v={product.occasion} />
            <Detail k="Designer's Note" v={product.designerNotes} italic />
          </div>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <a href={whatsappLink(settings, `Hello Wardrobe Talks, I'd love to know more about "${product.title}" (${product.subcategory}).`)} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe57] text-white py-4 text-xs uppercase tracking-luxury transition">
              <WhatsAppLogo size={16} /> Enquire via WhatsApp
            </a>
            <button onClick={() => setShowForm(true)} className="flex-1 flex items-center justify-center gap-2 bg-[#C6A972] hover:bg-[#D8C4A0] text-[#121212] py-4 text-xs uppercase tracking-luxury transition">
              <EmailLogo size={18} /> Email Enquiry
            </button>
          </div>
          <p className="mt-5 font-serif italic text-sm text-[#A8A8A8]">All pieces are made to order. Standard delivery 6–10 weeks.</p>
        </div>
      </div>

      {related.length > 0 && (
        <div className="mt-24">
          <SectionTitle title="You May Also Love" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-12">
            {related.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
          </div>
        </div>
      )}

      <AnimatePresence>{showForm && <EnquiryPopup product={product} onClose={close} />}</AnimatePresence>
    </div>
  )
}
