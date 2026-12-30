import { routeMetadata } from '@/lib/metadata'
import Link from 'next/link'
import { Hero } from '@/components/layout/Hero'
import { formatPostDate, getAllPosts, getAllProjects, homeProjects } from '@/lib/content'

const pipeline = [
  { k: 'in', what: 'cryptography · identity · infrastructure automation · APIs · developer tooling', where: 'AWS, Chef' },
  { k: 'via', what: 'RAG · knowledge graphs · ontology · evaluation · agentic workflows', where: 'Spark, Databricks, local LLMs' },
  { k: 'out', what: 'knowledge that people and AI systems can actually use', where: 'customer solutions' },
]

export const metadata = routeMetadata('/')

export default function Page() {
  const latestPost = getAllPosts()[0]
  const projects = getAllProjects()
  const { featured: featuredProject, names: projectNames } = homeProjects(projects)

  return (
    <main>
      <Hero />

      <section className="md:grid-lines px-5 md:px-10 py-12 md:py-16 border-b border-line">
        <h2 className="sr-only">
          Work pipeline from input domains through AI methods to customer outcomes
        </h2>
        <ol className="list-none m-0 p-0 divide-y divide-line">
          {pipeline.map(({ k, what, where }) => (
            <li
              key={k}
              className="grid grid-cols-[3rem_1fr] sm:grid-cols-[4rem_1fr_auto] gap-x-4 gap-y-1 md:gap-x-10 py-2.5 font-mono text-[0.8rem] leading-relaxed items-baseline"
            >
              <span className="text-ochre font-normal">{k}</span>
              <span className="text-ink">{what}</span>
              <span className="col-start-2 sm:col-start-3 text-ink-muted sm:whitespace-nowrap">
                {where}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 px-5 md:px-10 py-4 md:py-8">
        <Link
          href="/aboutme"
          className="group flex flex-col justify-between py-6 md:py-8 md:px-8 first:md:pl-0 border-b md:border-b-0 md:border-l border-line first:border-l-0 no-underline"
        >
          <div>
            <p className="label text-ink group-hover:text-ochre transition-colors mb-2">About</p>
            <p className="font-display font-semibold text-2xl md:text-3xl leading-tight tracking-tight text-ink group-hover:text-ochre transition-colors">
              The problem I like, and how I got here
            </p>
          </div>
          <p className="font-mono text-[0.75rem] text-ink-muted mt-4">AWS · Chef · Library Science</p>
        </Link>

        <Link
          href="/blog"
          className="group flex flex-col justify-between py-6 md:py-8 md:px-8 border-b md:border-b-0 md:border-l border-line no-underline"
        >
          <div>
            <p className="label text-ink group-hover:text-ochre transition-colors mb-2">Writing</p>
            <p className="font-display font-semibold text-2xl md:text-3xl leading-tight tracking-tight text-ink group-hover:text-ochre transition-colors">
              Essays and technical notes
            </p>
          </div>
          {latestPost && (
            <p className="font-mono text-[0.75rem] text-ink-muted mt-4">
              Latest: {latestPost.title} ({formatPostDate(latestPost.date, { year: 'numeric', month: 'short' })})
            </p>
          )}
        </Link>

        <Link
          href="/projects"
          className="group flex flex-col justify-between py-6 md:py-8 md:px-8 md:pr-0 border-b md:border-b-0 md:border-l border-line no-underline"
        >
          <div>
            <p className="label text-ink group-hover:text-ochre transition-colors mb-2">Projects</p>
            <p className="font-display font-semibold text-2xl md:text-3xl leading-tight tracking-tight text-ink group-hover:text-ochre transition-colors">
              {projectNames.length ? `${projectNames.join(', ')}, and others` : 'Projects'}
            </p>
          </div>
          {featuredProject && (
            <p className="font-mono text-[0.75rem] text-ink-muted mt-4">
              Featured: {featuredProject.title} · {projects.length} total
            </p>
          )}
        </Link>
      </section>
    </main>
  )
}
