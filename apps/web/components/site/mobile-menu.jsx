'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { PhoneLogo, WhatsAppLogo } from './brand-icons'
import { SocialIcons, whatsappLink } from './ui'

const EASE = [0.16, 1, 0.3, 1]
const button = 'flex-1 h-12 flex items-center justify-center gap-2.5 text-[11px] uppercase tracking-luxury [@media(max-width:339px)]:tracking-wide transition'

// The full-screen menu for phones and tablets. The list scrolls when the screen is too
// short for it, and uses two columns on a phone held sideways ("short" screens).
export function MobileMenu({ items, pathname, settings, onClose }) {
  const panel = useRef(null)
  const closeButton = useRef(null)

  useEffect(() => {
    const opener = document.activeElement
    document.body.style.overflow = 'hidden' // the page behind must not scroll
    closeButton.current?.focus({ preventScroll: true })

    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return
      const targets = panel.current.querySelectorAll('a, button')
      const edge = e.shiftKey ? targets[0] : targets[targets.length - 1]
      if (document.activeElement !== edge) return
      e.preventDefault()
      ;(e.shiftKey ? targets[targets.length - 1] : targets[0]).focus()
    }
    // The desktop menu takes over on a wide screen, for example when a tablet is turned.
    const wide = window.matchMedia('(min-width: 1024px)')
    window.addEventListener('keydown', onKey)
    wide.addEventListener('change', onClose)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onClose)
      opener?.focus?.({ preventScroll: true })
    }
  }, [onClose])

  return (
    <motion.div ref={panel} role="dialog" aria-modal="true" aria-label="Menu"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
      className="fixed inset-x-0 top-0 h-screen supports-[height:100dvh]:h-dvh z-[60] lg:hidden flex flex-col bg-[#0a0a0a]">
      <div className="shrink-0 flex justify-between items-center h-20 short:h-16 px-6 border-b border-[#C6A972]/20">
        <Link href="/" onClick={onClose} className="flex items-baseline gap-2">
          <span className="font-serif text-2xl tracking-wide text-[#F5F1E8]">Wardrobe</span>{' '}
          <span className="font-serif italic text-lg text-[#C6A972]">Talks</span>
        </Link>
        <button ref={closeButton} onClick={onClose} aria-label="Close menu" className="w-11 h-11 flex items-center justify-center border border-[#C6A972]/60 text-[#C6A972] active:bg-[#C6A972] active:text-[#121212] outline-none focus-visible:ring-1 focus-visible:ring-[#C6A972] transition"><X size={20} /></button>
      </div>

      <nav aria-label="Main" className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6">
        <ul className="min-h-full max-w-md short:max-w-2xl mx-auto flex flex-col justify-center py-4 compact:py-1 short:py-2 short:grid short:grid-cols-2 short:gap-x-12 short:content-center">
          {items.map((item, i) => {
            const active = pathname === item.href
            return (
              <motion.li key={item.href} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 + i * 0.05, duration: 0.5, ease: EASE }}
                className="border-b border-[#C6A972]/15 last:border-b-0 short:[&:nth-last-child(2)]:border-b-0">
                <Link href={item.href} onClick={onClose} aria-current={active ? 'page' : undefined}
                  className={`flex items-center justify-center gap-3 min-h-[56px] compact:min-h-[52px] tall:min-h-[72px] short:min-h-[48px] font-serif text-[26px] tall:text-3xl short:text-xl active:text-[#C6A972] transition-colors ${active ? 'text-[#C6A972]' : 'text-[#F5F1E8]'}`}>
                  {active && <span aria-hidden="true" className="w-5 h-px bg-[#C6A972]" />}
                  {item.label}
                  {active && <span aria-hidden="true" className="w-5 h-px bg-[#C6A972]" />}
                </Link>
              </motion.li>
            )
          })}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-[#C6A972]/20 px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] short:py-2">
        <div className="max-w-md short:max-w-2xl mx-auto short:flex short:items-center short:gap-6">
          <div className="flex gap-3 short:flex-1">
            <a href={whatsappLink(settings, 'Hello Wardrobe Talks!')} target="_blank" rel="noopener noreferrer" className={`${button} bg-[#25D366] text-white`}><WhatsAppLogo size={18} /> WhatsApp</a>
            <a href={`tel:${settings.whatsappNumber}`} className={`${button} border border-[#C6A972]/40 text-[#F5F1E8]`}><PhoneLogo size={20} /> Call</a>
          </div>
          <div className="mt-4 short:mt-0 flex justify-center"><SocialIcons settings={settings} size={30} /></div>
        </div>
      </div>
    </motion.div>
  )
}
