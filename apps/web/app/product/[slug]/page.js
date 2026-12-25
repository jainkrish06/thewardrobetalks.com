import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/site/json-ld'
import { ProductView } from '@/components/site/product'
import { findItem, getCatalog, productCard } from '@/lib/content'
import { pageMetadata } from '@/lib/page-metadata'
import { productPath, targetPath } from '@/lib/paths'
import { breadcrumbs } from '@/lib/structured-data'

export async function generateStaticParams() {
  const catalog = await getCatalog()
  return (catalog?.products || []).map((p) => ({ slug: decodeURIComponent(productPath(p).split('/').pop()) }))
}

async function loadProduct(params) {
  const { slug } = await params
  const catalog = await getCatalog()
  const product = findItem(catalog?.products || [], decodeURIComponent(slug))
  if (!product) notFound()
  return { product, products: catalog.products }
}

// Says what the piece is, as in "Mehr Crimson Couture – Bridal Lehenga", unless its name already does.
function searchTitle({ title, subcategory }) {
  const known = !subcategory || title.toLowerCase().includes(subcategory.toLowerCase().replace(/s$/, ''))
  return known ? title : `${title} – ${subcategory}`
}

export async function generateMetadata({ params }) {
  const { product } = await loadProduct(params)
  return pageMetadata({
    title: product.seoTitle || searchTitle(product),
    description: (product.seoDescription || product.description || `${product.title} by Wardrobe Talks, Hyderabad.`).slice(0, 160),
    path: productPath(product),
    image: product.images?.[0],
  })
}

export default async function Page({ params }) {
  const { product, products } = await loadProduct(params)
  const related = products
    .filter((p) => p.id !== product.id && p.subcategory === product.subcategory)
    .slice(0, 4)
    .map(productCard)
  const collection = targetPath(product.category)
  return (
    <>
      <JsonLd text={breadcrumbs([...(collection === '/' ? [] : [[product.category, collection]]), [product.title, productPath(product)]])} />
      <ProductView key={product.id} product={product} related={related} />
    </>
  )
}
