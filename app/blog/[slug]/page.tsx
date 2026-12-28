import { routeMetadata } from '@/lib/metadata'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MDXRemote } from 'next-mdx-remote/rsc'
import { formatPostDate, getAllPosts, getPost } from '@/lib/content'
import { Page, PageHeader } from '@/components/layout/PageHeader'
import { mdxComponents } from '@/components/blog/mdx'
import type { Metadata } from 'next'

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return getAllPosts().map(p => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) return {}
  return { title: post.title, description: post.description, ...routeMetadata(`/blog/${slug}`) }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const date = formatPostDate(post.date, { year: 'numeric', month: 'long', day: 'numeric' })

  return (
    <Page>
        <PageHeader eyebrow={date} title={post.title} subtitle={post.description} />
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] gap-6 md:gap-16">
          <aside className="font-mono text-[0.8rem] text-ink-muted leading-relaxed">
            <Link href="/blog" className="label text-ochre no-underline hover:underline">
              ← All writing
            </Link>
          </aside>
          <div className="prose max-w-prose">
            <MDXRemote
              source={post.content}
              components={mdxComponents}
              options={{ mdxOptions: { format: post.format } }}
            />
          </div>
        </div>
    </Page>
  )
}
