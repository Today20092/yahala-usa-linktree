// Layout for the topic atlas: one cluster per topic, one dot per story.
// Every dot has the same size, so a cluster's area follows its story count.

const PITCH = 3.55
const GOLDEN_ANGLE = 2.39996323
const HALO = 3.5

export const DOT_RADIUS = PITCH * 0.77

// Sunflower spiral: dot i sits at an equal-area step from the centre.
export function dotPositions(count: number): [number, number][] {
  return Array.from({ length: count }, (_, i) => {
    const r = PITCH * Math.sqrt(i)
    const theta = i * GOLDEN_ANGLE
    return [
      Math.round(r * Math.cos(theta) * 10) / 10,
      Math.round(r * Math.sin(theta) * 10) / 10,
    ]
  })
}

export const clusterRadius = (count: number) =>
  PITCH * Math.sqrt(Math.max(count - 1, 0)) + DOT_RADIUS + HALO

// Greedy packing, largest first: each cluster takes the free spot nearest the
// centre that touches a placed cluster. `aspect` stretches "nearest" sideways.
export function packTopics<T extends { count: number }>(
  topics: T[],
  aspect = 0.9,
) {
  const placed: (T & { x: number; y: number; r: number })[] = []
  for (const topic of [...topics].sort((a, b) => b.count - a.count)) {
    const r = clusterRadius(topic.count)
    let spot = { x: 0, y: 0 }
    let nearest = Infinity
    for (const anchor of placed) {
      for (let step = 0; step < 72; step++) {
        const angle = (step / 72) * 2 * Math.PI
        const x = anchor.x + (anchor.r + r) * Math.cos(angle)
        const y = anchor.y + (anchor.r + r) * Math.sin(angle)
        if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < p.r + r - 1e-6))
          continue
        const distance = Math.hypot(x / aspect, y)
        if (distance < nearest) {
          nearest = distance
          spot = { x, y }
        }
      }
    }
    placed.push({ ...topic, ...spot, r })
  }
  const left = Math.min(...placed.map((p) => p.x - p.r))
  const top = Math.min(...placed.map((p) => p.y - p.r))
  return {
    width: Math.max(...placed.map((p) => p.x + p.r)) - left,
    height: Math.max(...placed.map((p) => p.y + p.r)) - top,
    clusters: placed.map((p) => ({ ...p, x: p.x - left, y: p.y - top })),
  }
}
