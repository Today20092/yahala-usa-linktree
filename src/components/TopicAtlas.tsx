import { topicNames, type Topic } from '@/lib/story-topics'
import { DOT_RADIUS, dotPositions, packTopics } from '@/lib/topic-atlas'
import './TopicAtlas.css'

type Props = { topics: { id: Topic; count: number }[] }

const round = (value: number) => Math.round(value * 100) / 100
const percent = (value: number) => `${round(value * 100)}%`

// Links and CSS only: render it without a client directive.
export default function TopicAtlas({ topics }: Props) {
  if (!topics.length) return null
  const { width, height, clusters } = packTopics(topics)
  return (
    <ul
      className="topic-atlas"
      style={{ aspectRatio: `${round(width)} / ${round(height)}` }}
    >
      {clusters.map(({ id, count, x, y, r }, cluster) => (
        <li
          key={id}
          style={{
            left: percent((x - r) / width),
            top: percent((y - r) / height),
            width: percent((2 * r) / width),
          }}
        >
          <a
            className="topic-atlas__cluster"
            href={'/stories?topic=' + id}
            aria-label={`${topicNames[id]}, ${count} ${count === 1 ? 'story' : 'stories'}`}
          >
            <svg
              className="topic-atlas__dots"
              viewBox={`${round(-r)} ${round(-r)} ${round(2 * r)} ${round(2 * r)}`}
              aria-hidden="true"
            >
              {dotPositions(count).map(([cx, cy], dot) => (
                <circle
                  key={dot}
                  cx={cx}
                  cy={cy}
                  r={round(DOT_RADIUS)}
                  style={{ animationDelay: `${cluster * 70 + dot * 5}ms` }}
                />
              ))}
            </svg>
            <span className="topic-atlas__label bg-background text-foreground rounded-full px-2.5 py-1 text-xs font-bold">
              {topicNames[id]}{' '}
              <span className="text-muted-foreground font-semibold tabular-nums">
                {count}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
