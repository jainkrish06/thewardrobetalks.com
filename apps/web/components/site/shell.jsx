'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence } from 'framer-motion'
import { Menu } from 'lucide-react'
import { EmailLogo, MapLogo, PhoneLogo, WhatsAppLogo } from './brand-icons'
import { AgentTools } from './agent-tools'
import { useCatalog } from './catalog'
import { MobileMenu } from './mobile-menu'
import { normalizeUrl, SocialIcons, whatsappLink } from './ui'

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/women', label: 'Women' },
  { href: '/men', label: 'Men' },
  { href: '/celebrity', label: 'Celebrity' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' }
]

function Header({ settings }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const closeMenu = useCallback(() => setOpen(false), [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => { setOpen(false) }, [pathname])

  const solid = scrolled || pathname !== '/'
  return (
    <>
      <header className={`fixed top-0 inset-x-0 z-40 transition-all duration-500 ${solid ? 'bg-[#121212]/95 backdrop-blur-md border-b border-[#D8C4A0]/20' : 'bg-transparent'}`}>
        <div className="max-w-[1400px] mx-auto px-6 lg:px-12 flex items-center justify-between h-20">
          <Link href="/" className="flex items-baseline gap-2">
            <span className={`font-serif text-2xl tracking-wide ${solid ? 'text-[#F5F1E8]' : 'text-white'}`}>Wardrobe</span>{' '}
            <span className={`font-serif italic text-lg ${solid ? 'text-[#C6A972]' : 'text-[#D8C4A0]'}`}>Talks</span>
          </Link>
          <nav className="hidden lg:flex gap-9">
            {NAV.map((n) => {
              const active = pathname === n.href
              const colour = active ? (solid ? 'text-[#C6A972]' : 'text-[#D8C4A0]') : (solid ? 'text-[#F5F1E8]' : 'text-white')
              return (
                <Link key={n.href} href={n.href} aria-current={active ? 'page' : undefined} className={`text-xs uppercase tracking-luxury gold-underline transition ${colour}`}>{n.label}</Link>
              )
            })}
          </nav>
          <button onClick={() => setOpen(true)} aria-expanded={open} className="lg:hidden w-11 h-11 flex items-center justify-center border border-[#C6A972]/60 text-[#C6A972] active:bg-[#C6A972] active:text-[#121212] transition" aria-label="Open menu"><Menu size={20} /></button>
        </div>
      </header>

      {/* Kept outside the header: its blur effect would otherwise trap this full-screen menu inside it. */}
      <AnimatePresence>
        {open && <MobileMenu items={NAV} pathname={pathname} settings={settings} onClose={closeMenu} />}
      </AnimatePresence>
    </>
  )
}

function Footer({ settings, hasJournal }) {
  const explore = [...NAV, { href: '/bridal', label: 'Bridal Collection' }, ...(hasJournal ? [{ href: '/journal', label: 'Journal' }] : [])]
  return (
    <footer className="bg-[#0a0a0a] text-[#F5F1E8]/80 pt-20 pb-8 px-6 border-t border-[#C6A972]/20">
      <div className="max-w-[1400px] mx-auto grid md:grid-cols-4 gap-10">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-2xl text-[#F5F1E8]">Wardrobe</span>
            <span className="font-serif italic text-lg text-[#D8C4A0]">Talks</span>
          </div>
          <p className="mt-4 text-sm font-serif italic text-white/60">{settings.brandTagline || 'Where threads tell stories.'}</p>
        </div>
        <div>
          <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-4">Explore</p>
          <ul className="space-y-2 text-sm">
            {explore.map((n) => <li key={n.href}><Link href={n.href} className="hover:text-[#D8C4A0]">{n.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-4">Atelier</p>
          <a href={normalizeUrl(settings.storeMapsUrl)} target="_blank" rel="noopener noreferrer" className="text-sm hover:text-[#D8C4A0] flex items-start gap-2"><MapLogo size={18} className="mt-0.5 shrink-0" /> <span>{settings.storeAddress}</span></a>
          {settings.inquiryEmail && <a href={`mailto:${settings.inquiryEmail}`} className="text-sm mt-3 flex items-center gap-2 hover:text-[#D8C4A0]"><EmailLogo size={18} /> {settings.inquiryEmail}</a>}
          <a href={`tel:${settings.whatsappNumber}`} className="text-sm mt-3 flex items-center gap-2 hover:text-[#D8C4A0]"><PhoneLogo size={18} /> {settings.whatsappNumber}</a>
        </div>
        <div>
          <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0] mb-4">Follow</p>
          <SocialIcons settings={settings} />
        </div>
      </div>
      <div className="max-w-[1400px] mx-auto mt-16 pt-8 border-t border-white/10 text-[11px] text-white/60 text-center">
        © <span suppressHydrationWarning>{new Date().getFullYear()}</span> Wardrobe Talks. All pieces are handcrafted with intention.
      </div>
    </footer>
  )
}

export function SiteShell({ children }) {
  const { settings, blogs } = useCatalog()
  const pathname = usePathname()
  // Fade in when moving between pages, but show the first page straight away.
  const [firstPath] = useState(pathname)
  return (
    <div className="min-h-screen">
      <AgentTools />
      <Header settings={settings} />
      <main key={pathname} className={pathname === firstPath ? undefined : 'fade-up'}>{children}</main>
      <Footer settings={settings} hasJournal={blogs.length > 0} />
      {/* Sits above the corner where Netlify shows its badge. */}
      <a href={whatsappLink(settings, 'Hello Wardrobe Talks!')} target="_blank" rel="noopener noreferrer" className="fixed bottom-20 right-6 z-40 bg-[#25D366] hover:bg-[#1ebe57] text-white p-4 rounded-full shadow-2xl transition hover:scale-105" aria-label="Chat on WhatsApp">
        <WhatsAppLogo size={26} />
      </a>
    </div>
  )
}
