import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'

const source = await readFile(
  new URL('../src/lib/topic-atlas.ts', import.meta.url),
  'utf8',
)
const { packTopics, dotPositions, clusterRadius, DOT_RADIUS } = await import(
  `data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(source)).toString('base64')}`
)

const counts = [73, 54, 39, 33, 25, 23, 17, 14, 14, 14, 14, 4, 1]
const topics = counts.map((count, id) => ({ id, count }))
const { width, height, clusters } = packTopics(topics)

assert.equal(clusters.length, topics.length, 'every topic gets a cluster')
assert.deepEqual(
  clusters.map((c) => c.id),
  topics.map((t) => t.id),
  'clusters stay in largest-first order for keyboard and reading order',
)
for (const [i, a] of clusters.entries()) {
  assert.ok(
    a.x - a.r >= -1e-6 && a.x + a.r <= width + 1e-6,
    'cluster fits the width',
  )
  assert.ok(
    a.y - a.r >= -1e-6 && a.y + a.r <= height + 1e-6,
    'cluster fits the height',
  )
  for (const b of clusters.slice(i + 1))
    assert.ok(
      Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r - 1e-6,
      `clusters ${a.id} and ${b.id} must not overlap`,
    )
}
const wide = packTopics(topics, 2)
const tall = packTopics(topics, 0.5)
assert.ok(
  wide.width / wide.height > tall.width / tall.height,
  'aspect stretches the layout sideways',
)
assert.deepEqual(packTopics(topics), packTopics(topics), 'layout is stable')

for (const count of counts) {
  const dots = dotPositions(count)
  assert.equal(dots.length, count, 'one dot per story')
  for (const [x, y] of dots)
    assert.ok(
      Math.hypot(x, y) + DOT_RADIUS <= clusterRadius(count),
      'dots stay inside their cluster',
    )
}
assert.deepEqual(packTopics([]).clusters, [], 'no topics, no clusters')

console.log('topic atlas layout: ok')
