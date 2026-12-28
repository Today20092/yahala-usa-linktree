import { ArrowUpRight, Check } from 'lucide-react'
import { topicNames, type Topic } from '@/lib/story-topics'
import { cn } from '@/lib/utils'

// Equal-area spiral. One dot represents one eligible episode, independent of its views.
function StoryDots({ count, className }: { count: number; className: string }) {
  const pitch = Math.min(3.55, 30 / Math.sqrt(Math.max(count, 1)))
  const radius = pitch * 0.77
  return (
    <svg viewBox="-34 -34 68 68" aria-hidden="true" className={className}>
      {Array.from({ length: count }, (_, i) => {
        const r = pitch * Math.sqrt(i),
          theta = i * 2.39996323
        return (
          <circle
            key={i}
            cx={Math.round(r * Math.cos(theta) * 10) / 10}
            cy={Math.round(r * Math.sin(theta) * 10) / 10}
            r={radius}
            fill="currentColor"
          />
        )
      })}
    </svg>
  )
}

type Props = {
  topic: Topic
  count: number
  active?: boolean
  onChoose?: () => void
}
export default function StoryTopic({
  topic,
  count,
  active = false,
  onChoose,
}: Props) {
  const total = `${count} ${count === 1 ? 'story' : 'stories'}`
  if (!onChoose) {
    return (
      <a
        className="group hover:bg-muted focus-visible:ring-ring flex h-full w-full min-w-0 items-center gap-2 px-2 py-3 text-start [overflow-wrap:anywhere] !whitespace-normal focus-visible:ring-2 focus-visible:ring-inset sm:gap-3 sm:px-3"
        href={'/stories?topic=' + topic}
      >
        <StoryDots
          className="text-primary size-9 shrink-0 min-[375px]:size-11 sm:size-14"
          count={count}
        />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-sm leading-tight font-bold sm:text-base">
            {topicNames[topic]}
          </span>
          <span className="text-muted-foreground text-xs font-medium tabular-nums sm:text-sm">
            {total}
          </span>
        </span>
        <ArrowUpRight
          className="ms-auto hidden size-4 shrink-0 sm:block"
          aria-hidden="true"
        />
      </a>
    )
  }
  return (
    <button
      type="button"
      className={cn(
        'group border-border relative flex h-full min-h-14 w-full items-center gap-2 border-t px-1 py-2 text-start !whitespace-normal focus-visible:z-10 sm:gap-3 sm:px-2',
        active
          ? 'bg-foreground text-background'
          : 'text-foreground enabled:hover:bg-muted enabled:cursor-pointer',
        !count && !active && 'text-muted-foreground cursor-default',
      )}
      aria-pressed={active}
      disabled={count === 0 && !active}
      onClick={onChoose}
    >
      <StoryDots
        count={count}
        className={cn(
          'size-8 shrink-0 min-[420px]:size-9 lg:size-10',
          !active && 'text-primary',
        )}
      />
      <span className="flex min-w-0 flex-col gap-0.5 text-sm leading-tight [overflow-wrap:anywhere]">
        <span className="font-semibold">{topicNames[topic]}</span>
        <span
          className={cn(
            'inline-flex flex-wrap items-center gap-1 text-xs leading-4 tabular-nums',
            !active && 'text-muted-foreground',
          )}
        >
          {total}
          {active && <Check aria-hidden="true" className="size-3.5 shrink-0" />}
        </span>
      </span>
    </button>
  )
}
