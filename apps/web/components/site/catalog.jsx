'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { DEFAULT_SETTINGS, SHARED_API } from '@/lib/site'

const EMPTY = { products: [], gallery: [], hero: [], blogs: [], settings: DEFAULT_SETTINGS, loading: true }
const CatalogContext = createContext(EMPTY)

export const useCatalog = () => useContext(CatalogContext)

async function fetchData(path) {
  const res = await fetch(`${SHARED_API}/api${path}`)
  const body = await res.json()
  if (!body.success) throw new Error(body.error?.message)
  return body.data
}

// Pages normally arrive with their content. `initial` is null only when the page was
// built while the database was unreachable, and then the browser asks for it instead.
export function CatalogProvider({ initial, children }) {
  const [fetched, setFetched] = useState(null)

  useEffect(() => {
    if (initial) return
    const get = (path, fallback) => fetchData(path).catch(() => fallback)
    Promise.all([
      get('/products?limit=100', { items: [] }),
      get('/gallery', []),
      get('/hero', []),
      get('/blogs?limit=100', { items: [] }),
      get('/settings', DEFAULT_SETTINGS)
    ]).then(([products, gallery, hero, blogs, settings]) => {
      setFetched({ products: products.items, gallery, hero, blogs: blogs.items, settings })
    })
  }, [initial])

  const data = initial || fetched
  return <CatalogContext.Provider value={data ? { ...data, loading: false } : EMPTY}>{children}</CatalogContext.Provider>
}
