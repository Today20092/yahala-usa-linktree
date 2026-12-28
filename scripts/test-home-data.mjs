import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { createServer } from 'vite'

// Load the production modules with the same YAML, JSON and base URL handling as Astro.
const vite = await createServer({
  configFile: false,
  base: '/preview/',
  resolve: { alias: { '@': resolve('src') } },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})

try {
  const { siteConfig, socialSeo } = await vite.ssrLoadModule(
    '/src/lib/site-config.ts',
  )
  const origin = new URL('https://example.test')
  for (const page of ['index', 'about', 'contact', 'stories']) {
    const seo = socialSeo(page, {
      title: 'Ya Hala',
      description: 'Stories',
      alt: 'Cover',
      origin,
      baseUrl: '/preview',
      type: page === 'about' ? 'profile' : 'website',
    })
    const canonical = `https://example.test/preview/${page === 'index' ? '' : page}`
    const image = `https://example.test/preview/${siteConfig.site.ogImages?.[page] ?? siteConfig.site.ogImage}`
    assert.equal(seo.canonical, canonical)
    assert.equal(seo.openGraph.basic.url, canonical)
    assert.equal(seo.openGraph.basic.image, image)
    assert.equal(seo.twitter.image, image)
    assert.equal(
      seo.openGraph.basic.type,
      page === 'about' ? 'profile' : 'website',
    )
  }

  const { profilePage } = await vite.ssrLoadModule('/src/lib/profile-page.ts')
  for (const page of ['index', 'about']) {
    const { seo, structuredData } = profilePage(page, origin)
    assert.equal(structuredData.url, seo.canonical)
    assert.equal(structuredData.image, seo.openGraph.basic.image)
    assert.equal(structuredData.isPartOf.url, 'https://example.test/preview/')
    assert.equal(
      structuredData.mainEntity['@id'],
      seo.canonical + (page === 'index' ? '#person' : '#haithem'),
    )
  }

  // Evaluate the join with a missing primary channel and a valid secondary one.
  const { default: catalog } = await vite.ssrLoadModule(
    '/src/data/latest-youtube-videos.json',
  )
  const fallback = 'https://www.youtube.com/@example'
  siteConfig.socialLinks = [{ id: 'youtube', url: fallback }]
  siteConfig.youtubeChannels = [
    { id: 'first' },
    { id: 'second', branding: { logoSrc: 'profileImage' } },
  ]
  catalog.second = { latestVideoId: 'bbbbbbbbbbb' }
  const home = '/src/components/sections/home/home-data.ts'
  const missing = await vite.ssrLoadModule(home)
  assert.deepEqual(
    missing.latestChannels.map((card) => card.id),
    ['second'],
  )
  assert.equal(missing.latestEpisodeUrl, fallback)
  assert.equal(missing.latestEpisodePublished, undefined)
  assert.equal(missing.latestChannels[0].primary, false)
  assert.equal(
    missing.latestChannels[0].branding.logoSrc,
    '/preview/yahala-channel-logo-88.png',
  )

  catalog.first = { latestVideoId: 'aaaaaaaaaaa' }
  const complete = await vite.ssrLoadModule(home + '?complete')
  assert.deepEqual(
    complete.latestChannels.map((card) => card.video.videoId),
    ['aaaaaaaaaaa', 'bbbbbbbbbbb'],
  )
  assert.deepEqual(
    complete.latestChannels.map((card) => card.primary),
    [true, false],
  )
  assert.equal(complete.latestEpisodeUrl, complete.latestChannels[0].video.url)
  assert.equal(
    complete.latestChannels[0].branding.logoSrc,
    '/preview/' + siteConfig.site.profileImage,
  )
} finally {
  await vite.close()
}
console.log('Homepage channel selection, fallback and subpath metadata passed.')
