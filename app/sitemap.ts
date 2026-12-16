import type { MetadataRoute } from 'next'
import { getAllPosts, getAllProjects } from '@/lib/content'

const site = 'https://kimberlygarmoe.com'

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['/', '/aboutme', '/blog', '/projects', '/writing-samples']
  return [
    ...pages.map(path => ({ url: `${site}${path === '/' ? '' : path}` })),
    ...getAllPosts().map(post => ({ url: `${site}/blog/${post.slug}`, lastModified: post.date })),
    ...getAllProjects().map(project => ({ url: `${site}/projects/${project.slug}` })),
  ]
}
