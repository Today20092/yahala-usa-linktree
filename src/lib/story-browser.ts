import assignments from '../data/story-topics.json'
import type { Topic } from './story-topics'
import type { CityVideo, VisitedPlaces } from './site-config'
import { sortVideosByPublishedDate } from './video-recency.js'
import { youtubeVideosById } from './youtube-videos'
import businessLocations from '../data/business-locations.json'

const topics = new Map<string, Topic>(
  Object.entries(assignments).flatMap(([topic, ids]) =>
    ids.map((id) => [id, topic as Topic] as const),
  ),
)

export type BusinessLocation = {
  name: string
  address: string
  latitude: number
  longitude: number
}

export type Story = CityVideo & {
  topic: Topic
  state: string
  city?: string
  location: string
  businessLocation?: BusinessLocation
}

export const buildStories = (visitedPlaces: VisitedPlaces): Story[] => {
  const locatedStories = (visitedPlaces.stateGroups ?? []).flatMap((group) => [
    ...group.stateVideos.map((video) => ({
      ...video,
      state: group.state,
      location: group.state,
    })),
    ...group.places.flatMap((place) =>
      (place.videos ?? []).map((video) => ({
        ...video,
        state: group.state,
        city: place.city,
        location: place.label ?? `${place.city}, ${group.abbreviation}`,
      })),
    ),
  ])
  const locatedVideoIds = new Set(
    locatedStories.map((story) => story.videoId).filter(Boolean),
  )
  const unassignedStories = Object.values(youtubeVideosById)
    .filter((video) => !locatedVideoIds.has(video.videoId))
    .map((video) => ({
      ...video,
      state: '',
      location: 'Location not yet assigned',
    }))

  return sortVideosByPublishedDate(
    [...locatedStories, ...unassignedStories]
      .filter((story) => {
        const video = story.videoId && youtubeVideosById[story.videoId]
        return (
          video &&
          video.isShort === false &&
          !(video.width && video.height && video.width <= video.height)
        )
      })
      // Stories are serialized into the page HTML: keep only the fields the UI reads.
      .map(
        ({
          videoId,
          url,
          title,
          thumbnail,
          published,
          state,
          city,
          location,
        }: Omit<Story, 'topic'>) => ({
          topic: topics.get(videoId ?? '') ?? 'more',
          videoId,
          url,
          title,
          thumbnail,
          published,
          state,
          city,
          location,
          businessLocation: (
            businessLocations as Record<string, BusinessLocation>
          )[videoId ?? ''],
        }),
      ),
  )
}
