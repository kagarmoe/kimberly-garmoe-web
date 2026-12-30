import { routeMetadata } from '@/lib/metadata'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MDXRemote } from 'next-mdx-remote/rsc'
import { getAllProjects, getProject, projectStatusLabel } from '@/lib/content'
import { Page, PageHeader } from '@/components/layout/PageHeader'
import type { Metadata } from 'next'

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return getAllProjects().map(p => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) return {}
  return { title: project.title, description: project.description, ...routeMetadata(`/projects/${slug}`) }
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) notFound()

  return (
    <Page>
        <PageHeader eyebrow={projectStatusLabel[project.status]} title={project.title} subtitle={project.description} />
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] gap-6 md:gap-16">
          <aside className="font-mono text-[0.8rem] text-ink-muted leading-relaxed space-y-4">
            <div>
              <Link href="/projects" className="label text-ochre no-underline hover:underline">
                ← All projects
              </Link>
            </div>
            {project.tech && <p>{project.tech.join(', ')}</p>}
            {(project.repo || project.live || project.docs) && (
              <ul className="list-none m-0 p-0 space-y-1">
                {project.repo && <li><a href={project.repo}>Repository ↗</a></li>}
                {project.live && <li><a href={project.live}>Live ↗</a></li>}
                {project.docs && <li><a href={project.docs}>Docs ↗</a></li>}
              </ul>
            )}
          </aside>
          <div className="prose max-w-prose">
            <MDXRemote source={project.content} />
          </div>
        </div>
    </Page>
  )
}
