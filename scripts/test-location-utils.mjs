import { fileURLToPath } from 'node:url'
import { check, resolveConfig } from 'prettier'
import { inferLocationForVideo, testLocationUtils } from './location-utils.mjs'
import {
  addVisitedPlaces,
  formatSiteConfig,
  readSiteConfig,
  siteConfigPath,
} from './site-places-utils.mjs'

await testLocationUtils()

const originalFetch = globalThis.fetch
let geocodeRequests = 0
globalThis.fetch = async () => {
  geocodeRequests += 1
  return { ok: true, json: async () => [] }
}
try {
  await inferLocationForVideo({
    description: 'Location: Columbus, Ohio',
    places: [],
    geocodeCache: {},
  })
} finally {
  globalThis.fetch = originalFetch
}
if (geocodeRequests !== 1) {
  throw new Error(
    `Expected one geocode request per candidate, got ${geocodeRequests}`,
  )
}

const siteConfig = {
  visitedPlaces: {
    places: [
      {
        city: 'Chicago',
        state: 'Illinois',
        latitude: 41.8781,
        longitude: -87.6298,
      },
    ],
  },
}
const added = addVisitedPlaces(siteConfig, [
  {
    city: 'Chicago',
    state: 'Illinois',
    latitude: 41.8781,
    longitude: -87.6298,
  },
  { city: 'Columbus', state: 'Ohio', latitude: 39.9612, longitude: -82.9988 },
])
if (added.length !== 1 || added[0].city !== 'Columbus') {
  throw new Error('Expected only missing valid places to be added')
}

const filepath = fileURLToPath(siteConfigPath)
const refreshed = await readSiteConfig()
addVisitedPlaces(refreshed, [
  { city: "Test 'Aina", state: 'Hawaii', latitude: 21.3, longitude: -157.8 },
])
if (
  !(await check(await formatSiteConfig(refreshed), {
    ...(await resolveConfig(filepath)),
    filepath,
  }))
) {
  throw new Error('Expected the refreshed site.yaml to pass format:check')
}

console.log('Location utilities are valid.')
