'use client'

import { motion } from 'framer-motion'
import { EmailLogo, InstagramLogo, PhoneLogo, WhatsAppLogo } from './brand-icons'
import { useCatalog } from './catalog'
import { useInquiry } from './use-inquiry'
import { normalizeUrl, PageTitle, reveal, SocialIcons, whatsappLink } from './ui'

const inputClass = 'w-full px-4 py-3.5 bg-[#1C1C1C] border border-[#C6A972]/20 focus:border-[#C6A972] outline-none text-sm'

export function ContactView() {
  const { settings } = useCatalog()
  const { field, submit, status, error, reset } = useInquiry()
  return (
    <div className="pt-32 pb-24 px-6 max-w-[1400px] mx-auto">
      <PageTitle kicker="Get in Touch" title="Begin the Conversation" sub="For consultations, custom orders, and press enquiries." />
      <div className="grid lg:grid-cols-2 gap-16">
        <motion.div {...reveal(30, 0.8)}>
          <h2 className="font-serif text-2xl mb-6">The Atelier</h2>
          <p className="text-[#D8C4A0] mb-6 leading-relaxed"><a href={normalizeUrl(settings.storeMapsUrl)} target="_blank" rel="noopener noreferrer" className="hover:text-[#C6A972]">{settings.storeAddress}</a><br />India</p>
          <div className="space-y-3 text-sm text-[#D8C4A0]">
            <a href={`tel:${settings.whatsappNumber}`} className="flex items-center gap-3 hover:text-[#C6A972]"><PhoneLogo size={20} /> {settings.whatsappNumber}</a>
            {settings.inquiryEmail && <a href={`mailto:${settings.inquiryEmail}`} className="flex items-center gap-3 hover:text-[#C6A972]"><EmailLogo size={20} /> {settings.inquiryEmail}</a>}
            {settings.instagramUrl && <a href={normalizeUrl(settings.instagramUrl)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-[#C6A972]"><InstagramLogo size={20} /> @wardrobe.talks</a>}
          </div>
          <p className="mt-10 uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-2">Studio hours</p>
          <p className="text-sm text-[#D8C4A0]">Mon – Sat · 11am – 7pm · By appointment</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={whatsappLink(settings)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#1ebe57] text-white px-6 py-3 text-xs uppercase tracking-luxury"><WhatsAppLogo size={16} /> Chat on WhatsApp</a>
            {settings.whatsappCommunity && (
              <a href={normalizeUrl(settings.whatsappCommunity)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white px-6 py-3 text-xs uppercase tracking-luxury transition"><WhatsAppLogo size={16} /> Join Community</a>
            )}
          </div>
          <div className="mt-8">
            <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-3">Follow</p>
            <SocialIcons settings={settings} />
          </div>
        </motion.div>
        <motion.div {...reveal(30, 0.8, 0.15)}>
          {status === 'sent' ? (
            <div className="bg-[#1C1C1C] p-10 text-center" role="status">
              <p className="font-serif text-3xl text-[#C6A972]">Thank you.</p>
              <p className="mt-3 text-sm text-[#A8A8A8] font-serif italic">Your message has been received. We&apos;ll be in touch within 24 hours.</p>
              <button onClick={reset} className="mt-6 text-xs uppercase tracking-luxury text-[#C6A972]">Send another</button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <input required maxLength={120} autoComplete="name" aria-label="Your name" placeholder="Your name" {...field('name')} className={inputClass} />
              <input required maxLength={200} type="email" autoComplete="email" aria-label="Email" placeholder="Email" {...field('email')} className={inputClass} />
              <input maxLength={40} type="tel" autoComplete="tel" aria-label="Phone (optional)" placeholder="Phone (optional)" {...field('phone')} className={inputClass} />
              <textarea required maxLength={5000} rows={6} aria-label="Message" placeholder="Tell us about your enquiry" {...field('message')} className={inputClass} />
              {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
              <button type="submit" disabled={status === 'sending'} className="w-full bg-[#C6A972] hover:bg-[#D8C4A0] disabled:opacity-60 text-[#121212] py-4 text-xs uppercase tracking-luxury transition">{status === 'sending' ? 'Sending…' : 'Send Enquiry'}</button>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  )
}
