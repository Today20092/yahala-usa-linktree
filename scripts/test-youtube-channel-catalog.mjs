import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import {
  newestEpisode,
  readEpisode,
  refreshEpisode,
} from '../src/worker/latest-episode.js'
import {
  deriveChannelCatalog,
  isValidYoutubePublishedDate,
  mergeVideoCache,
  normalizeVideoMetadata,
  regularVideosFromPlaylist,
  youtubePublishedTimestamp,
} from './youtube-video-utils.mjs'

const channel = { id: 'main', channelId: 'channel', name: 'YaHala' }
const regularUploads = regularVideosFromPlaylist({
  webpage_url: 'https://www.youtube.com/@YaHalaUSA/videos',
  entries: [
    { id: 'aaaaaaaaaaa', url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' },
    { id: 'bbbbbbbbbbb', url: 'https://www.youtube.com/shorts/bbbbbbbbbbb' },
    { id: 'aaaaaaaaaaa' },
    null,
  ],
})
if (regularUploads.length !== 1 || regularUploads[0].isShort !== false) {
  throw new Error('Only regular Videos-tab entries may be confirmed uploads')
}
try {
  regularVideosFromPlaylist({
    webpage_url: 'https://www.youtube.com/@YaHalaUSA/shorts',
  })
  throw new Error('Expected the Shorts tab to be rejected')
} catch (error) {
  if (!error.message.includes('must come from')) throw error
}
if (
  mergeVideoCache({ known: { videoId: 'known', isShort: true } }, [
    { videoId: 'known', isShort: false },
  ]).known.isShort !== true
) {
  throw new Error(
    'Stale metadata must never undo a confirmed Short classification',
  )
}
if (normalizeVideoMetadata({ videoId: 'unknown' }).isShort !== undefined) {
  throw new Error(
    'Unclassified feed videos must not default to regular uploads',
  )
}
if (
  normalizeVideoMetadata({ videoId: 'known' }, { isShort: true }).isShort !==
  true
) {
  throw new Error('Metadata refreshes must preserve confirmed Shorts')
}
const result = deriveChannelCatalog({
  channel,
  feedChannelTitle: 'YaHala USA',
  feedVideos: [{ videoId: 'aaaaaaaaaaa', title: 'Feed title' }],
  tabVideos: [
    { videoId: 'bbbbbbbbbbb', title: 'Tab title' },
    { videoId: 'aaaaaaaaaaa', title: 'Old title' },
  ],
  previous: { latestVideoId: 'ccccccccccc' },
  cache: {
    aaaaaaaaaaa: { videoId: 'aaaaaaaaaaa', description: 'Cached detail' },
  },
})

if (result?.latest.videoIds.join(',') !== 'bbbbbbbbbbb,aaaaaaaaaaa') {
  throw new Error('Expected tab order with feed metadata merged')
}
if (result.videos[1].title !== 'Feed title') {
  throw new Error('Expected feed metadata to override matching tab metadata')
}
if (result.videos[1].description !== 'Cached detail') {
  throw new Error('Expected rich cached metadata to survive a normal refresh')
}

const fallback = deriveChannelCatalog({
  channel,
  previous: { videoIds: ['ccccccccccc'] },
  cache: { ccccccccccc: { videoId: 'ccccccccccc', title: 'Cached' } },
})
if (fallback?.videos[0].title !== 'Cached') {
  throw new Error('Expected cached catalog fallback')
}

const legacyFallback = deriveChannelCatalog({
  channel,
  previous: { videoIds: [], latestVideoId: 'ccccccccccc' },
  cache: { ccccccccccc: { videoId: 'ccccccccccc', title: 'Legacy cached' } },
})
if (legacyFallback?.videos[0].title !== 'Legacy cached') {
  throw new Error('Expected empty videoIds to use legacy catalog fallback')
}

const publicationCache = mergeVideoCache(
  {
    ddddddddddd: {
      videoId: 'ddddddddddd',
      published: '2025-01-02T03:04:05Z',
    },
  },
  [
    { videoId: 'ddddddddddd', published: '' },
    { videoId: 'eeeeeeeeeee', published: '2025-03-04T05:06:07Z' },
    { videoId: 'fffffffffff', published: 'not-a-date' },
    null,
  ],
)
if (publicationCache.ddddddddddd.published !== '2025-01-02T03:04:05Z') {
  throw new Error('Expected a failed refresh to preserve a trustworthy date')
}
if (publicationCache.eeeeeeeeeee.published !== '2025-03-04T05:06:07Z') {
  throw new Error('Expected a successful backfill to retain its date')
}
if (publicationCache.fffffffffff.published !== '') {
  throw new Error('Expected invalid publication dates to remain empty')
}
if (Object.keys(publicationCache).length !== 3) {
  throw new Error('Expected an unavailable-video result to be recoverable')
}
if (!isValidYoutubePublishedDate('2025-01-02T03:04:05Z')) {
  throw new Error('Expected ISO 8601 publication timestamps to be valid')
}
if (isValidYoutubePublishedDate('2025-01-02')) {
  throw new Error('Expected date-only publication values to be invalid')
}
if (isValidYoutubePublishedDate('2025-02-30')) {
  throw new Error('Expected impossible calendar dates to be invalid')
}
if (youtubePublishedTimestamp(1735787045) !== '2025-01-02T03:04:05.000Z') {
  throw new Error('Expected YouTube timestamps to use ISO 8601')
}
if (
  youtubePublishedTimestamp(null) ||
  youtubePublishedTimestamp('') ||
  youtubePublishedTimestamp('not-a-timestamp')
) {
  throw new Error(
    'Expected missing or invalid YouTube timestamps to stay empty',
  )
}

// The homepage follows published full episodes even when the feed is out of order.
const entry = (id, day, path = 'watch?v=') => `<entry>
  <yt:videoId>${id}</yt:videoId><title>Title &amp; more</title>
  <link rel="alternate" href="https://www.youtube.com/${path}${id}"/>
  <published>2026-12-${day}T20:00:00Z</published></entry>`
const now = Date.parse('2026-12-27T21:00:00Z')
const shorts = entry('aaaaaaaaaaa', 27, 'shorts/')
const feed =
  shorts +
  entry('bbbbbbbbbbb', 22) +
  entry('ccccccccccc', 24) +
  entry('ddddddddddd', 28) +
  entry('invalid', 25)
assert.equal(newestEpisode(feed, now)?.videoId, 'ccccccccccc')
assert.equal(newestEpisode(feed, now)?.title, 'Title & more')
assert.equal(newestEpisode(shorts, now), undefined)
assert.equal(newestEpisode('<html>Unavailable</html>', now), undefined)

// Run the Worker queries against SQLite, including a stale response and an outage.
const sqlite = new DatabaseSync(':memory:')
const db = {
  prepare(sql) {
    const statement = sqlite.prepare(sql)
    return {
      run: () => statement.run(),
      bind: (...args) => ({
        run: () => statement.run(...args),
        first: () => statement.get(...args),
      }),
    }
  },
}
const originalFetch = globalThis.fetch
try {
  const refresh = async (entries) => {
    globalThis.fetch = async () =>
      new Response(
        '<yt:channelId>test</yt:channelId>' +
          entries.replaceAll('2026-', '2020-'),
      )
    await refreshEpisode(db, 'test')
  }
  await refresh(entry('bbbbbbbbbbb', 22))
  await refresh(entry('ccccccccccc', 24))
  await refresh(shorts)
  await refresh(entry('bbbbbbbbbbb', 22))
  globalThis.fetch = async () => new Response(null, { status: 503 })
  await assert.rejects(refreshEpisode(db, 'test'), /503/)
  assert.equal((await readEpisode(db, 'test')).video, 'ccccccccccc')
} finally {
  globalThis.fetch = originalFetch
  sqlite.close()
}

console.log('YouTube channel catalog is valid.')
