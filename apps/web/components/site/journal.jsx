'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { blogPath } from '@/lib/paths'
import { useCatalog } from './catalog'
import { PageTitle, Photo, reveal } from './ui'

export function JournalView() {
  const { blogs, loading } = useCatalog()
  return (
    <div className="pt-32 pb-24 px-6 max-w-[1400px] mx-auto">
      <PageTitle kicker="The Journal" title="Stories from the Atelier" />
      {blogs.length === 0 && <p className="text-center font-serif italic text-[#A8A8A8] py-20">{loading ? 'Loading…' : 'New stories are on their way.'}</p>}
      <div className="grid md:grid-cols-3 gap-10">
        {blogs.map((b, i) => (
          <motion.div key={b.id} {...reveal(30, 0.7, (i % 3) * 0.1)}>
            <Link href={blogPath(b)} className="text-left group block">
              <div className="zoom-img aspect-[4/3]"><Photo src={b.cover} alt={b.title} sizes="(min-width: 768px) 33vw, 100vw" /></div>
              <h2 className="font-serif text-2xl mt-5 group-hover:text-[#C6A972] transition">{b.title}</h2>
              <p className="text-sm text-[#A8A8A8] mt-2 line-clamp-3">{b.excerpt}</p>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export function ArticleView({ blog }) {
  return (
    <article className="pt-32 pb-24 max-w-3xl mx-auto px-6">
      <Link href="/journal" className="inline-block text-xs uppercase tracking-luxury text-[#A8A8A8] hover:text-[#C6A972] mb-8">← Back to Journal</Link>
      <p className="uppercase tracking-luxury text-[10px] text-[#D8C4A0]">Journal</p>
      <h1 className="font-serif text-4xl md:text-5xl font-light mt-3 leading-tight">{blog.title}</h1>
      {blog.cover && <div className="zoom-img aspect-[16/9] mt-10"><Photo src={blog.cover} alt={blog.title} sizes="(min-width: 768px) 720px, 100vw" priority /></div>}
      <div className="mt-10 font-serif text-lg leading-relaxed text-[#F5F1E8] whitespace-pre-line">{blog.content}</div>
    </article>
  )
}
