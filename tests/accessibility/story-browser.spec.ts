import { expect, test, type Page } from '@playwright/test'
import { serializeProps } from 'astro/runtime/server/serialize.js'
import type { Story } from '../../src/lib/story-browser'

// Keep the built pages and their normal hydration, replacing only the island data.
async function fixture(
  page: Page,
  component: 'StoryBrowser' | 'StoryMapShell',
  props: object,
) {
  const path = component === 'StoryBrowser' ? '/stories' : '/'
  await page.route(
    (url) => url.hostname === '127.0.0.1' && url.pathname === path,
    async (route) => {
      const response = await route.fetch()
      const html = await response.text()
      const island = new RegExp(
        `(<astro-island [^>]*component-url="[^"]*/${component}\\.[^"]+"[^>]* props=")[^"]*"`,
      )
      const data = serializeProps(props)
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
      const body = html.replace(island, (_, start) => start + data + '"')
      expect(body !== html, `Missing ${component} island`).toBe(true)
      await route.fulfill({ response, body })
    },
  )
}

function story(index: number): Story {
  const videoId = String(index).padStart(11, '0')
  const state = index < 48 ? 'Illinois' : 'Ohio'
  const city = index < 25 ? 'Oak Park' : index < 48 ? 'Chicago' : 'Columbus'
  return {
    videoId,
    state,
    city,
    location: city + ', ' + state,
    topic: 'food',
    title: 'Story ' + index,
    url: 'https://www.youtube.com/watch?v=' + videoId,
    published: new Date(
      Date.UTC(2025, 0, 1, 12) - index * 86400000,
    ).toISOString(),
  }
}

test.beforeEach(async ({ page }) => {
  await page.route(/^https:/, (route) => route.abort())
})

test('location filters reset pagination and survive history traversal', async ({
  page,
}) => {
  await fixture(page, 'StoryBrowser', {
    stories: Array.from({ length: 50 }, (_, i) => story(i)),
    places: [],
  })
  await page.goto('/stories')
  const cards = page.getByRole('link', { name: /Open on YouTube/ })
  const more = page.getByRole('button', { name: 'Load more' })
  await expect(cards).toHaveCount(24)
  await more.press('Enter')
  await expect(cards).toHaveCount(48)
  await expect(cards.nth(24)).toBeFocused()
  await more.press('Enter')
  await expect(cards).toHaveCount(50)
  await expect(cards.nth(48)).toBeFocused()
  await expect(more).toHaveCount(0)

  const summary = page.locator('search summary')
  if (await summary.isVisible()) await summary.click()
  const state = page.getByRole('combobox', { name: 'State', exact: true })
  const city = page.getByRole('combobox', { name: 'City', exact: true })
  await expect(city).toBeDisabled()
  await state.fill('Ill')
  await expect(page.getByRole('option', { name: 'Illinois' })).toBeVisible()
  await state.press('ArrowDown')
  await state.press('Enter')
  await expect(page).toHaveURL(/\/stories\?state=Illinois$/)
  await expect(cards).toHaveCount(24)
  await more.click()
  await expect(cards).toHaveCount(48)
  await expect(more).toHaveCount(0)
  await page.getByRole('button', { name: 'Show city options' }).click()
  await expect(page.getByRole('option')).toHaveText([
    'All cities',
    'Chicago',
    'Oak Park',
  ])
  await page.getByRole('option', { name: 'Oak Park' }).click()
  await expect(page).toHaveURL(/\/stories\?state=Illinois&city=Oak\+Park$/)
  await expect(cards).toHaveCount(24)
  await more.click()
  await expect(cards).toHaveCount(25)
  await expect(more).toHaveCount(0)
  await page.goBack()
  await expect(city).toHaveValue('All cities')
  await expect(page.getByText(/Showing 24 of 48 stories/)).toBeVisible()
  await page.goForward()
  await expect(city).toHaveValue('Oak Park')
  await expect(page.getByText(/Showing 24 of 25 stories/)).toBeVisible()
  await state.fill('Ohio')
  await page.getByRole('option', { name: 'Ohio' }).click()
  await expect(page).toHaveURL(/\/stories\?state=Ohio$/)
  await expect(city).toHaveValue('All cities')
  await expect(cards.locator('h2')).toHaveText(['Story 48', 'Story 49'])
})

test('stale location links show no matches until cleared', async ({ page }) => {
  await fixture(page, 'StoryBrowser', {
    stories: [story(0), story(49)],
    places: [],
  })
  for (const query of [
    'state=Ohio&city=Oak+Park',
    'city=Columbus',
    'state=Unknown',
  ]) {
    await page.goto('/stories?' + query)
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      /\/stories$/,
    )
    await expect(
      page.getByRole('heading', { name: 'No stories match these filters.' }),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: /Open on YouTube/ }),
    ).toHaveCount(0)
    await page.getByRole('button', { name: 'Clear filters' }).click()
    await expect(page).toHaveURL(/\/stories$/)
    await expect(
      page.getByRole('link', { name: /Open on YouTube/ }),
    ).toHaveCount(2)
  }
})

test('a homepage city pin opens the matching state and city', async ({
  page,
}) => {
  await page.route('https://basemaps.cartocdn.com/gl/**/style.json', (route) =>
    route.fulfill({
      json: {
        version: 8,
        sources: {},
        layers: [{ id: 'background', type: 'background' }],
      },
    }),
  )
  await fixture(page, 'StoryMapShell', {
    places: [
      {
        id: 'city:Illinois:Oak Park',
        kind: 'city',
        state: 'Illinois',
        city: 'Oak Park',
        label: 'Oak Park',
        latitude: 41.88,
        longitude: -87.78,
        storyCount: 1,
        stories: [],
      },
    ],
  })
  await fixture(page, 'StoryBrowser', {
    stories: [story(0), story(26), story(49)],
    places: [],
  })
  await page.goto('/')
  const map = page.getByRole('region', { name: 'Map', exact: true })
  await map.scrollIntoViewIfNeeded()
  await map.getByRole('button', { name: /Oak Park/ }).press('Enter')
  await map.getByRole('link', { name: 'Browse stories' }).press('Enter')
  await expect(page).toHaveURL(/\/stories\?state=Illinois&city=Oak\+Park$/)
  await expect(
    page.getByRole('combobox', { name: 'State', exact: true }),
  ).toHaveValue('Illinois')
  await expect(
    page.getByRole('combobox', { name: 'City', exact: true }),
  ).toHaveValue('Oak Park')
  await expect(
    page.getByRole('link', { name: /Open on YouTube/ }),
  ).toHaveAttribute('href', story(0).url!)
})

test('cards keep invalid dates last, announce New and recover a missing thumbnail', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2025-02-12T12:00:00Z'))
  const title = 'أهلاً في Oak Park ' + 'عنوان'.repeat(24)
  await fixture(page, 'StoryBrowser', {
    stories: [
      { ...story(2), published: undefined },
      story(1),
      { ...story(3), published: 'invalid' },
      { ...story(0), title },
    ],
    places: [],
  })
  await page.goto('/stories?state=Illinois')
  const cards = page.getByRole('link', { name: /Open on YouTube/ })
  await expect(cards.locator('h2')).toHaveText([
    title,
    'Story 1',
    'Story 2',
    'Story 3',
  ])
  await expect(cards.locator('time')).toHaveText([
    'Jan 1, 2025',
    'Dec 31, 2024',
  ])
  const first = cards.first()
  await expect(first).toHaveAccessibleName(
    'New ' + title + ' Oak Park, Illinois Jan 1, 2025 Open on YouTube',
  )
  await expect(first.getByText('New')).toBeVisible()
  await expect(cards.nth(1)).not.toHaveAccessibleName(/New/)
  await expect(first.locator('h2')).toHaveAttribute('dir', 'auto')
  await expect(first).toHaveAttribute('href', story(0).url!)
  await first.scrollIntoViewIfNeeded()
  await expect(first.locator('img')).toHaveAttribute(
    'src',
    'https://img.youtube.com/vi/00000000000/hqdefault.jpg',
  )
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
  await page.getByLabel('Sort by date').selectOption('oldest')
  await expect(cards.locator('h2')).toHaveText([
    'Story 1',
    title,
    'Story 2',
    'Story 3',
  ])
})
