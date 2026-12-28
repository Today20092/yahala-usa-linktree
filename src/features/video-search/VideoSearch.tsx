import { QueryClient, useQuery } from '@tanstack/react-query'
import { useRef, useState, type SubmitEvent } from 'react'
import {
  ArrowUpRightIcon,
  Clock3Icon,
  LoaderCircleIcon,
  SearchIcon,
  SparklesIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import type {
  VideoSearchCopy,
  VideoSearchResponse,
  VideoSearchResult,
} from '@/lib/video-search'
import {
  youtubeThumbnailFallbackUrl,
  getYoutubeVideoId,
} from '@/lib/youtube-video-id.js'

type Props = {
  copy: VideoSearchCopy
}

const formatTimestamp = (seconds: number) => {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(safeSeconds / 60)
  const remaining = safeSeconds % 60
  return `${minutes}:${remaining.toString().padStart(2, '0')}`
}

const isRtl = (value: string) => /[\u0600-\u06ff]/.test(value)

function ResultCard({
  result,
  copy,
}: {
  result: VideoSearchResult
  copy: VideoSearchCopy
}) {
  const videoId = getYoutubeVideoId(result.url)
  const thumbnailFallback = videoId ? youtubeThumbnailFallbackUrl(videoId) : ''

  return (
    <Card size="sm" className="text-left">
      <CardHeader>
        <div className="flex items-start gap-3">
          <img
            src={result.thumbnail}
            alt=""
            className="aspect-video w-28 shrink-0 rounded-lg object-cover sm:w-36"
            loading="lazy"
            decoding="async"
            data-fallback-src={thumbnailFallback}
          />
          <div className="min-w-0 flex-1">
            <h3 dir="auto" className="ui-card-title break-words">
              {result.title}
            </h3>
            <CardDescription className="ui-meta mt-2 flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                <Clock3Icon data-icon="inline-start" />
                {formatTimestamp(result.startSeconds)}
              </Badge>
              {result.language && (
                <Badge variant="outline">{result.language.toUpperCase()}</Badge>
              )}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p
          dir={isRtl(result.excerpt) ? 'rtl' : 'ltr'}
          className="ui-meta line-clamp-4 leading-relaxed font-normal"
        >
          {result.excerpt}
        </p>
      </CardContent>
      <CardFooter className="justify-end">
        <Button
          size="sm"
          nativeButton={false}
          role="link"
          render={
            <a
              href={result.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`${copy.watchLabel}: ${result.title} at ${formatTimestamp(result.startSeconds)}`}
            />
          }
        >
          {copy.watchLabel}
          <ArrowUpRightIcon data-icon="inline-end" />
        </Button>
      </CardFooter>
    </Card>
  )
}

export default function VideoSearch({ copy }: Props) {
  // Keep submitted searches in this island's memory only.
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60_000,
            retry: false,
            refetchOnWindowFocus: false,
          },
        },
      }),
  )
  const [query, setQuery] = useState('')
  const [lastQuery, setLastQuery] = useState('')
  const availability = useQuery(
    {
      queryKey: ['video-search', 'availability'],
      queryFn: async ({ signal }) => {
        const response = await fetch('/api/video-search/availability', {
          signal,
        })
        if (!response.ok) return false
        return (await response.json()).searchReady === true
      },
    },
    client,
  )
  const [results, setResults] = useState<VideoSearchResult[]>([])
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>(
    'idle',
  )
  const searchPending = useRef(false)

  if (!availability.data) return null

  const runSearch = async (searchQuery: string) => {
    const normalizedQuery = searchQuery.trim()
    if (normalizedQuery.length < 2 || searchPending.current) return

    searchPending.current = true
    setLastQuery(normalizedQuery)
    setStatus('loading')
    try {
      const matches = await client.fetchQuery({
        queryKey: [
          'video-search',
          'results',
          normalizedQuery,
          copy.resultLimit,
        ],
        queryFn: async ({ signal }) => {
          const params = new URLSearchParams({
            q: normalizedQuery,
            limit: String(copy.resultLimit),
          })
          const response = await fetch(`/api/video-search?${params}`, {
            signal,
          })
          if (!response.ok) throw new Error('Search request failed')
          const payload: VideoSearchResponse = await response.json()
          if (!Array.isArray(payload.results))
            throw new Error('Invalid search response')
          return payload.results
        },
      })
      setResults(matches)
      setStatus('done')
    } catch {
      setResults([])
      setStatus('error')
    } finally {
      searchPending.current = false
    }
  }

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void runSearch(query)
  }

  const searchExample = (exampleQuery: string) => {
    setQuery(exampleQuery)
    void runSearch(exampleQuery)
  }

  return (
    <section
      className="ui-section-block animate-fade-in-up mx-auto w-full max-w-xl px-4 text-left delay-300 sm:px-6"
      aria-labelledby="video-search-title"
    >
      <Card className="gap-5 py-5 shadow-xs">
        <CardHeader className="gap-3 px-5 sm:px-6">
          <Badge variant="secondary" className="ui-meta bg-muted w-fit">
            <SparklesIcon data-icon="inline-start" />
            {copy.eyebrow}
          </Badge>
          <h2 id="video-search-title" className="ui-section-title max-w-md">
            {copy.title}
          </h2>
          <CardDescription className="ui-body max-w-prose text-sm sm:text-base">
            {copy.description}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-5 sm:px-6">
          <label
            htmlFor="video-search-query"
            className="text-foreground mb-2 block text-sm font-semibold"
          >
            {copy.title}
          </label>
          <p id="video-search-help" className="ui-meta mb-2">
            Enter at least 2 characters.
          </p>
          <search>
            <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="video-search-query"
                type="search"
                aria-describedby="video-search-help"
                required
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={copy.placeholder}
                minLength={2}
                maxLength={200}
                dir="auto"
                autoComplete="off"
                className="h-11 rounded-2xl px-4 text-[0.95rem] shadow-sm sm:h-10"
              />
              <Button
                type="submit"
                size="lg"
                disabled={status === 'loading'}
                className="h-11 gap-2 rounded-2xl px-4 sm:h-10"
              >
                {status === 'loading' ? (
                  <LoaderCircleIcon
                    data-icon="inline-start"
                    className="animate-spin"
                  />
                ) : (
                  <SearchIcon data-icon="inline-start" />
                )}
                <span>
                  {status === 'loading' ? 'Searching' : copy.buttonLabel}
                </span>
              </Button>
            </form>
          </search>

          {copy.exampleQueries.length > 0 && status === 'idle' && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {copy.exampleQueries.map((exampleQuery) => (
                <Button
                  key={exampleQuery}
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="ui-meta bg-muted hover:text-foreground rounded-full px-3"
                  onClick={() => searchExample(exampleQuery)}
                >
                  {exampleQuery}
                </Button>
              ))}
            </div>
          )}

          <p role="status" aria-atomic="true" className="ui-meta mt-5">
            {status === 'loading' && copy.loadingLabel}
            {status === 'error' &&
              `${copy.errorLabel} ${copy.errorDescription}`}
            {status === 'done' &&
              `${results.length} ${copy.resultLabel} for "${lastQuery}"`}
          </p>
          <div
            className="mt-3 flex flex-col gap-3"
            aria-busy={status === 'loading'}
          >
            {status === 'loading' && (
              <>
                {[0, 1, 2].map((item) => (
                  <div key={item} className="flex gap-3 rounded-xl border p-3">
                    <Skeleton className="aspect-video w-28 shrink-0" />
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-4 w-4/5" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  </div>
                ))}
              </>
            )}

            {status === 'done' && results.length === 0 && (
              <Empty>
                <EmptyTitle>
                  {copy.emptyLabel}
                  {lastQuery ? ` for "${lastQuery}"` : ''}
                </EmptyTitle>
                <EmptyDescription>{copy.emptyDescription}</EmptyDescription>
              </Empty>
            )}

            {status === 'error' && (
              <Empty>
                <EmptyTitle>{copy.errorLabel}</EmptyTitle>
                <EmptyDescription>{copy.errorDescription}</EmptyDescription>
              </Empty>
            )}

            {status === 'done' && results.length > 0 && (
              <>
                {results.map((result) => (
                  <ResultCard
                    key={`${result.videoId}:${result.startSeconds}`}
                    result={result}
                    copy={copy}
                  />
                ))}
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
