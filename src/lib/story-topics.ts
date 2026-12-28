// Stable public routes. Only published IDs and editorial labels belong here.
export const topicNames = {
  food: 'Food & markets',
  community: 'Faith & community',
  cities: 'Cities & travel',
  business: 'Business & brands',
  education: 'Education & careers',
  health: 'Health & care',
  culture: 'People & culture',
  immigration: 'Law & immigration',
  money: 'Money & contracts',
  science: 'Science & tech',
  homes: 'Homes & real estate',
  jewelry: 'Gold & jewelry',
  more: 'More stories',
}
export type Topic = keyof typeof topicNames

export function countTopics(stories: { topic: Topic }[]) {
  const totals = new Map<Topic, number>()
  for (const story of stories)
    totals.set(story.topic, (totals.get(story.topic) ?? 0) + 1)
  return (Object.keys(topicNames) as Topic[])
    .filter((id) => totals.has(id))
    .map((id) => ({ id, count: totals.get(id)! }))
    .sort((a, b) => b.count - a.count)
}
