import { entriesFromFeed } from '../lib/youtube-feed.js'
import { resolveYoutubeReference } from '../lib/youtube-video-id.js'

export function newestEpisode(xml, now = Date.now()) {
  return entriesFromFeed(xml)
    .filter(
      ({ videoId, title, alternate, url, published }) =>
        /^[\w-]{11}$/.test(videoId) &&
        title &&
        alternate === url &&
        Date.parse(published) <= now,
    )
    .sort((a, b) => Date.parse(b.published) - Date.parse(a.published))[0]
}

export async function refreshEpisode(db, channel) {
  const response = await fetch(
    'https://www.youtube.com/feeds/videos.xml?channel_id=' +
      encodeURIComponent(channel),
    { signal: AbortSignal.timeout(10000) },
  )
  if (!response.ok) throw new Error('YouTube feed returned ' + response.status)
  const xml = await response.text()
  if (!xml.includes('<yt:channelId>' + channel + '</yt:channelId>'))
    throw new Error('Unexpected YouTube channel feed')
  const episode = newestEpisode(xml)
  // A burst of Shorts can fill the entire feed. Keep the last known episode.
  if (!episode) return
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS latest_episodes (
    channel TEXT PRIMARY KEY, video TEXT NOT NULL, title TEXT NOT NULL, published INTEGER NOT NULL
  )`,
    )
    .run()
  await db
    .prepare(
      `INSERT INTO latest_episodes (channel, video, title, published)
    VALUES (?, ?, ?, ?) ON CONFLICT(channel) DO UPDATE SET
    video=excluded.video, title=excluded.title, published=excluded.published
    WHERE excluded.published > latest_episodes.published OR
      (excluded.video = latest_episodes.video AND excluded.title != latest_episodes.title AND excluded.published = latest_episodes.published)`,
    )
    .bind(
      channel,
      episode.videoId,
      episode.title,
      Date.parse(episode.published),
    )
    .run()
}

export async function readEpisode(db, channel) {
  try {
    return await db
      .prepare(
        'SELECT video, title, published FROM latest_episodes WHERE channel = ?',
      )
      .bind(channel)
      .first()
  } catch (error) {
    // The static card also covers first deploy before the first scheduled run.
    console.warn('Latest episode unavailable', error)
    return null
  }
}

export function applyEpisode(rewriter, episode) {
  if (!episode) return
  const ref = resolveYoutubeReference(episode.video)
  if (!ref) return
  const date = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(episode.published)
  const link = (el) => el.setAttribute('href', ref.url)
  let current = false
  const card = (selector, update) =>
    rewriter.on('[data-latest-card] ' + selector, {
      element(el) {
        if (current) update(el)
      },
    })
  rewriter.on('[data-latest-link]', {
    element(el) {
      if (episode.published >= Date.parse(el.getAttribute('data-latest-link')))
        link(el)
    },
  })
  rewriter.on('[data-latest-card]', {
    element(el) {
      current =
        episode.published >= Date.parse(el.getAttribute('data-latest-card'))
    },
  })
  card('a', link)
  card('img[data-fallback-src]', (el) => {
    el.setAttribute('src', ref.thumbnail)
    el.setAttribute('data-fallback-src', ref.thumbnailFallback)
    el.setAttribute('alt', episode.title)
  })
  card('[data-latest-title]', (el) => el.setInnerContent(episode.title))
  card('[data-latest-date]', (el) => el.setInnerContent('Published ' + date))
}
