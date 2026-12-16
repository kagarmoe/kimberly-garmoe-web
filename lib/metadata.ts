import type { Metadata } from 'next'

/** The site's share card: the hero banner, already in public/. */
const shareImage = { url: '/images/banner.jpg', width: 1920, height: 641, alt: 'Kimberly Garmoe' }

/**
 * Canonical URL and share-card fields for one route. A page's openGraph replaces the
 * layout's whole openGraph object, so every page sets all of it here.
 */
export function routeMetadata(path: string): Pick<Metadata, 'alternates' | 'openGraph'> {
  return {
    alternates: { canonical: path },
    openGraph: { siteName: 'Kimberly Garmoe', locale: 'en_US', type: 'website', url: path, images: [shareImage] },
  }
}
