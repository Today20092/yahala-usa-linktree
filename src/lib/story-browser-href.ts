// Kept apart from story-browser.ts so client islands do not bundle the video catalog.
export const storyBrowserHref = (state?: string, city?: string) => {
  const params = new URLSearchParams()
  if (state) params.set('state', state)
  if (state && city) params.set('city', city)
  const query = params.toString()
  return `/stories${query ? `?${query}` : ''}`
}
