import latestYoutubeVideos from '@/data/latest-youtube-videos.json'
import { summarizeReach } from '@/lib/reach-summary'
import { getBaseUrl, resolveSiteAsset, siteConfig } from '@/lib/site-config'
import { resolveYoutubeVideo } from '@/lib/youtube-videos'

const { site, youtubeChannels, socialLinks, socialReach } = siteConfig
const baseUrl = getBaseUrl(import.meta.env.BASE_URL)
export const reach = summarizeReach(socialReach)

const latestByChannel: Record<string, { latestVideoId?: string }> =
  latestYoutubeVideos

export const latestChannels = youtubeChannels.flatMap(
  ({ id, name, description, branding }) => {
    const video = resolveYoutubeVideo({
      videoId: latestByChannel[id]?.latestVideoId,
    })
    if (!video) return []

    const logoSrc =
      branding?.logoSrc === 'profileImage'
        ? resolveSiteAsset(baseUrl, 'yahala-channel-logo-88.png')
        : (branding?.logoSrc ?? resolveSiteAsset(baseUrl, site.profileImage))

    return [
      {
        id,
        primary: id === youtubeChannels[0]?.id,
        name,
        description,
        video,
        branding: { ...branding, logoSrc },
      },
    ]
  },
)
export type LatestChannel = (typeof latestChannels)[number]

// Only the primary channel supplies the hero link, even if another has a new story.
const primaryEpisode = latestChannels.find((card) => card.primary)?.video
export const latestEpisodePublished = primaryEpisode?.published
export const latestEpisodeUrl =
  primaryEpisode?.url ?? socialLinks.find((link) => link.id === 'youtube')?.url
