'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { imageSrcSet, sizedImage } from '@/lib/images'
import { productPath } from '@/lib/paths'
import { EmailLogo, FacebookLogo, InstagramLogo, YouTubeLogo } from './brand-icons'

const EASE = [0.16, 1, 0.3, 1]

// Animation props for an element that slides up and fades in when scrolled to.
export const reveal = (y, duration, delay = 0, margin) => ({
  initial: { opacity: 0, y },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, ...(margin ? { margin } : {}) },
  transition: { duration, delay, ease: EASE }
})

// An image that downloads at the size it is shown. `sizes` says how wide that is.
export function Photo({ src, alt = '', sizes, priority = false, className = 'w-full h-full object-cover' }) {
  const [failedSrc, setFailedSrc] = useState(null)
  if (!src) return <div className={`bg-[#1C1C1C] ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined} />

  const useOriginal = failedSrc === src
  return (
    <img
      src={useOriginal ? src : sizedImage(src, 828)}
      srcSet={useOriginal ? undefined : imageSrcSet(src)}
      sizes={sizes}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  )
}

export const normalizeUrl = (url) => {
  const value = (url || '').trim()
  if (!value) return ''
  if (/^(https?:\/\/|mailto:)/i.test(value)) return value
  return value.startsWith('//') ? `https:${value}` : `https://${value}`
}

export const whatsappLink = (settings, message) =>
  `https://wa.me/${(settings.whatsappNumber || '').replace(/[^0-9]/g, '')}${message ? `?text=${encodeURIComponent(message)}` : ''}`

export function SectionTitle({ kicker, title, sub, as = 'h2' }) {
  const Heading = motion[as]
  return (
    <motion.div {...reveal(35, 0.8, 0, '-50px')} className="text-center mb-14">
      {kicker && <motion.p {...reveal(15, 0.6, 0.1)} className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-3">{kicker}</motion.p>}
      <Heading {...reveal(20, 0.8, 0.2)} className="font-serif text-4xl md:text-5xl font-light text-[#F5F1E8]">{title}</Heading>
      {sub && <motion.p {...reveal(15, 0.7, 0.3)} className="mt-3 font-serif italic text-[#A8A8A8] max-w-xl mx-auto">{sub}</motion.p>}
    </motion.div>
  )
}

export function PageTitle({ kicker, title, sub }) {
  return (
    <motion.div {...reveal(30, 0.8, 0, '-50px')} className="text-center mb-12">
      <motion.p {...reveal(12, 0.5, 0.1)} className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-3">{kicker}</motion.p>
      <motion.h1 {...reveal(20, 0.8, 0.2)} className="font-serif text-5xl md:text-6xl font-light text-[#F5F1E8]">{title}</motion.h1>
      {sub && <motion.p {...reveal(15, 0.7, 0.3)} className="mt-5 font-serif italic text-[#A8A8A8] max-w-xl mx-auto">{sub}</motion.p>}
    </motion.div>
  )
}

// `eager` cards are on screen when the page opens, so they load first and do not fade in.
export function ProductCard({ p, index = 0, heading = 'h3', eager = false }) {
  const delay = (index % 4) * 0.08
  const Heading = motion[heading]
  return (
    <motion.div {...(eager ? {} : reveal(30, 0.7, delay, '-30px'))}>
      <Link href={productPath(p)} className="text-left group block w-full">
        <div className="zoom-img relative aspect-[3/4] bg-[#1C1C1C] overflow-hidden">
          <Photo src={p.images?.[0]} alt={p.title} sizes="(min-width: 1024px) 330px, (min-width: 768px) 33vw, 50vw" priority={eager} />
          {p.featured && <span className="absolute top-3 left-3 bg-[#C6A972] text-[#121212] text-[9px] uppercase tracking-luxury px-2 py-1">Signature</span>}
        </div>
        <div className="pt-4 px-1">
          <motion.p {...reveal(8, 0.5, delay + 0.1)} className="text-[10px] uppercase tracking-luxury text-[#C6A972]">{p.subcategory}</motion.p>
          <Heading {...reveal(10, 0.6, delay + 0.18)} className="font-serif text-lg mt-1.5 group-hover:text-[#C6A972] transition">{p.title}</Heading>
          <motion.p {...reveal(8, 0.5, delay + 0.25)} className="text-xs text-[#A8A8A8] italic mt-1 line-clamp-1">{p.fabric}</motion.p>
        </div>
      </Link>
    </motion.div>
  )
}

export function SocialIcons({ settings, size = 32 }) {
  const links = [
    { Icon: InstagramLogo, href: normalizeUrl(settings.instagramUrl), label: 'Instagram' },
    { Icon: FacebookLogo, href: normalizeUrl(settings.facebookUrl), label: 'Facebook' },
    { Icon: YouTubeLogo, href: normalizeUrl(settings.youtubeUrl), label: 'YouTube' },
    { Icon: EmailLogo, href: settings.inquiryEmail ? `mailto:${settings.inquiryEmail}` : '', label: 'Email' }
  ].filter((link) => link.href)
  return (
    <div className="flex items-center gap-3">
      {links.map(({ Icon, href, label }) => (
        <a key={label} href={href} target={href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer" aria-label={label}
          className="w-10 h-10 inline-flex items-center justify-center transition hover:scale-110">
          <Icon size={size} />
        </a>
      ))}
    </div>
  )
}
