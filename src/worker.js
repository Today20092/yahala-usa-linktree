const PRIMARY_HOST = 'yahalausa.net'
const REDIRECT_HOSTS = new Set([
  'www.yahalausa.net',
  'yahalausa.co',
  'www.yahalausa.co',
])

const createNonce = () => {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes))
}

const createContentSecurityPolicy = (nonce) =>
  [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "img-src 'self' data: https://i.ytimg.com https://img.youtube.com https://tile.openstreetmap.org",
    `script-src 'self' 'nonce-${nonce}' https://static.cloudflareinsights.com https://challenges.cloudflare.com`,
    'frame-src https://challenges.cloudflare.com',
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "connect-src 'self' https://tiles.openfreemap.org https://tile.openstreetmap.org https://basemaps.cartocdn.com https://tiles.basemaps.cartocdn.com https://cloudflareinsights.com",
    "worker-src 'self' blob:",
    'upgrade-insecure-requests',
  ].join('; ')

const SECURITY_HEADERS = {
  'Permissions-Policy':
    'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
}

const withSecurityHeaders = (response, episode) => {
  const headers = new Headers(response.headers)
  const contentType = headers.get('content-type') ?? ''
  const nonce = createNonce()

  Object.entries(SECURITY_HEADERS).forEach(([header, value]) => {
    headers.set(header, value)
  })
  headers.set('Content-Security-Policy', createContentSecurityPolicy(nonce))
  // _headers also marks a missing /_astro/ file immutable; never let a browser keep that 404.
  if (contentType.includes('text/html') || response.status === 404)
    headers.set('Cache-Control', 'no-store')

  const securedResponse = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })

  if (!contentType.includes('text/html')) return securedResponse

  const rewriter = new HTMLRewriter().on('script', {
    element(element) {
      element.setAttribute('nonce', nonce)
    },
  })
  applyEpisode(rewriter, episode)
  return rewriter.transform(securedResponse)
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const videoSearch = createVideoSearch(env)

    if (REDIRECT_HOSTS.has(url.hostname)) {
      url.hostname = PRIMARY_HOST
      return Response.redirect(url.toString(), 301)
    }

    if (
      [
        '/api/testimonials',
        '/api/testimonials/review',
        '/api/admin/testimonials',
      ].includes(url.pathname)
    ) {
      return createTestimonials(env, {
        to: String(parse(siteYaml)?.partnership?.email ?? '').trim(),
      })(request)
    }

    if (url.pathname === '/api/admin/requests') {
      return handleAdminRequests(request, env)
    }

    if (url.pathname === partnershipPath) {
      return createPartnership(env, {
        to: String(parse(siteYaml)?.partnership?.email ?? '').trim(),
      }).submit(request)
    }

    if (url.pathname === '/api/video-search' && request.method === 'GET') {
      return videoSearch.search(request)
    }

    if (
      url.pathname === '/api/video-search/availability' &&
      request.method === 'GET'
    ) {
      return videoSearch.availability()
    }

    if (
      url.pathname === '/api/admin/video-search/reindex' &&
      request.method === 'POST'
    ) {
      return videoSearch.reindex(request)
    }

    if (
      url.pathname === '/api/admin/video-search/status' &&
      request.method === 'GET'
    ) {
      return videoSearch.status(request)
    }

    if (url.pathname === '/' && request.method === 'GET') {
      const [response, episode] = await Promise.all([
        env.ASSETS.fetch(request),
        readEpisode(env.TESTIMONIALS_DB, primaryChannelId),
      ])
      return withSecurityHeaders(response, episode)
    }
    return withSecurityHeaders(await env.ASSETS.fetch(request))
  },

  async scheduled(event, env, ctx) {
    if (event.cron === '*/5 * * * *') {
      ctx.waitUntil(refreshEpisode(env.TESTIMONIALS_DB, primaryChannelId))
      return
    }
    ctx.waitUntil(createVideoSearch(env).sync())
    ctx.waitUntil(cleanupRequests(env))
  },

  async queue(batch, env) {
    const videoSearch = createVideoSearch(env)
    for (const message of batch.messages) {
      await videoSearch.consume(message)
    }
  },
}
import { parse } from 'yaml'
import siteYaml from './data/site.yaml'
import { partnershipPath } from './lib/partnership.ts'
import { createPartnership } from './worker/partnership.js'
import { cleanupRequests, handleAdminRequests } from './worker/requests.js'
import { createTestimonials } from './worker/testimonials.js'
import { createVideoSearch } from './worker/video-search.js'
import {
  applyEpisode,
  readEpisode,
  refreshEpisode,
} from './worker/latest-episode.js'

const primaryChannelId = parse(siteYaml).youtubeChannels[0].channelId
