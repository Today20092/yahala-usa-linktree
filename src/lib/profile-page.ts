import {
  getBaseUrl,
  resolveSiteAsset,
  siteConfig,
  socialSeo,
} from './site-config'

// Both profiles describe the same host. Keep their published entity IDs and
// page-specific descriptions stable across the share card and JSON-LD.
export function profilePage(page: 'index' | 'about', origin?: URL) {
  const { about, site, socialLinks } = siteConfig
  const baseUrl = getBaseUrl(import.meta.env.BASE_URL)
  const home = page === 'index'
  const content = home ? site : about
  const seo = socialSeo(page, {
    title: content.pageTitle,
    description: content.pageDescription,
    alt: home ? site.heroImageAlt : `Ya Hala share card for ${about.name}`,
    type: home ? 'website' : 'profile',
    baseUrl,
    origin,
  })
  const url = seo.canonical
  const sameAs = socialLinks.map((link) => link.url)
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${url}#profile-page`,
    url,
    name: seo.title,
    description: seo.description,
    image: seo.openGraph.basic.image,
    inLanguage: 'en',
    isPartOf: {
      '@type': 'WebSite',
      ...(home && { '@id': `${url}#website` }),
      url: new URL(baseUrl, origin).toString(),
      name: site.siteName,
    },
    mainEntity: {
      '@type': 'Person',
      '@id': `${url}#${home ? 'person' : 'haithem'}`,
      name: home ? site.profileName : about.name,
      ...(home && { alternateName: site.siteName }),
      description: home ? site.pageDescription : about.heroStatement,
      ...(home && { image: resolveSiteAsset(baseUrl, site.profileImage) }),
      url,
      sameAs,
      ...(!home && { jobTitle: 'Host and storyteller' }),
    },
    ...(home && { significantLink: sameAs }),
  }
  return { seo, structuredData }
}
