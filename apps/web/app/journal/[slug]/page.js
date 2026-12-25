import { notFound } from 'next/navigation'
import { ArticleView } from '@/components/site/journal'
import { findItem, getCatalog } from '@/lib/content'
import { pageMetadata } from '@/lib/page-metadata'
import { blogPath } from '@/lib/paths'

export async function generateStaticParams() {
  const catalog = await getCatalog()
  return (catalog?.blogs || []).map((b) => ({ slug: decodeURIComponent(blogPath(b).split('/').pop()) }))
}

async function loadBlog(params) {
  const { slug } = await params
  const catalog = await getCatalog()
  return findItem(catalog?.blogs || [], decodeURIComponent(slug)) || notFound()
}

export async function generateMetadata({ params }) {
  const blog = await loadBlog(params)
  return pageMetadata({
    title: blog.seoTitle || blog.title,
    description: (blog.seoDescription || blog.excerpt || blog.title).slice(0, 160),
    path: blogPath(blog),
    image: blog.cover,
  })
}

export default async function Page({ params }) {
  return <ArticleView blog={await loadBlog(params)} />
}
