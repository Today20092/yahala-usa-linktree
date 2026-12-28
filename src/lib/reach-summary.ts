import type { SocialReach } from './site-config'

const wholeMillions = (value: number) => Math.floor(value / 1_000_000)
const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 0,
})
const date = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
const formatDate = (value: string) => date.format(new Date(value))

export function summarizeReach({ items, updatedAt }: SocialReach) {
  const grouped = new Map<
    string,
    { platform: string; total: number; period: string }
  >()
  const views = new Map<string, number>()
  let total = 0
  for (const item of items) {
    const { platform, value } = item
    total += value
    if (item.metric === 'Views') {
      const id = platform.toLowerCase()
      views.set(id, (views.get(id) ?? 0) + value)
    }

    // The first entry supplies the reporting window for a platform's chart row.
    const row = grouped.get(platform)
    if (row) {
      row.total += value
    } else {
      const end = formatDate(item.updatedAt ?? updatedAt)
      const period = item.periodStart
        ? `${formatDate(item.periodStart)} – ${end}`
        : `Updated ${end}`
      grouped.set(platform, { platform, total: value, period })
    }
  }

  const ranked = [...grouped.values()].sort(
    (a, b) => b.total - a.total || a.platform.localeCompare(b.platform),
  )
  const largest = ranked[0]?.total ?? 0
  const millions = wholeMillions(total)
  return {
    total,
    millions,
    compactReach: compact.format(millions * 1_000_000),
    platformViews: (id: string) => views.get(id) ?? 0,
    platforms: ranked.map((row) => ({
      ...row,
      millions: wholeMillions(row.total),
      share: largest > 0 ? (row.total / largest) * 100 : 0,
    })),
  }
}
