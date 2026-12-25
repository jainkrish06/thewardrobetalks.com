'use client'

import { useEffect, useRef } from 'react'
import { byDisplayOrder, productPath } from '@/lib/paths'
import { OPENING_HOURS, SITE_URL } from '@/lib/site'
import { useCatalog } from './catalog'

const answer = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data) }] })

// Lets an AI assistant built into the browser search the designs and read the contact details.
// Browsers without this feature (WebMCP) skip it. The tools only read; they never send anything.
export function AgentTools() {
  const catalog = useCatalog()
  const latest = useRef(catalog)
  latest.current = catalog

  useEffect(() => {
    // Chrome 152 moved this from navigator to document.
    const context = document.modelContext || navigator.modelContext
    if (!context?.registerTool) return
    const stop = new AbortController()
    const add = (tool) => {
      try {
        Promise.resolve(context.registerTool(tool, { signal: stop.signal })).catch(() => {})
      } catch { /* already registered, or an older version of the feature */ }
    }
    add({
      name: 'search_designs',
      description: 'Search the Wardrobe Talks lookbook of made-to-order bridal and occasion wear. Returns up to 50 matching designs with links.',
      inputSchema: {
        type: 'object',
        properties: { query: { type: 'string', description: 'Words to look for, such as "red lehenga" or "sherwani". Leave empty to list the designs.' } }
      },
      annotations: { readOnlyHint: true },
      execute: async ({ query } = {}) => {
        const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean)
        const designs = [...latest.current.products].sort(byDisplayOrder).filter((p) => {
          const text = [p.title, p.category, p.subcategory, p.fabric].join(' ').toLowerCase()
          return words.every((word) => text.includes(word))
        })
        return answer(designs.slice(0, 50).map((p) => ({ title: p.title, category: p.category, type: p.subcategory, fabric: p.fabric, url: SITE_URL + productPath(p) })))
      }
    })
    add({
      name: 'get_contact_details',
      description: 'Get the phone, WhatsApp, email, address and opening hours of the Wardrobe Talks studio in Hyderabad.',
      inputSchema: { type: 'object', properties: {} },
      annotations: { readOnlyHint: true },
      execute: async () => {
        const { whatsappNumber, inquiryEmail, storeAddress, storeMapsUrl } = latest.current.settings
        return answer({ phone: whatsappNumber, whatsapp: whatsappNumber, email: inquiryEmail, address: storeAddress, map: storeMapsUrl, hours: OPENING_HOURS.text })
      }
    })
    return () => stop.abort()
  }, [])

  return null
}
