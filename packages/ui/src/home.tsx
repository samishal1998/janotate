import { orbitalArt } from './orbital-art'
import React, { useEffect, useState } from 'react'
import { WorkspaceHeader } from './workspace-header'
import { Input } from './components/ui/input'
import { Select, SelectOption } from './components/ui/select'
import { ConnectAgent } from './connect-agent'
import { Icon } from './components/icon'
import { buttonVariants } from './components/ui/button'
import './home.css'

type RecentReview = {
  id: string
  title: string
  mode: 'session' | 'workspace'
  updated_at: string
  item_count: number
}

const timestamp = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
const reviewUrl = (id: string) =>
  '/review/' + encodeURIComponent(id) + '?view=focus'

export function Home() {
  const [reviews, setReviews] = useState<RecentReview[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    let pending = false
    async function refresh() {
      if (pending || document.hidden) return
      pending = true
      try {
        const response = await fetch('/api/reviews/recent', {
          signal: controller.signal,
          cache: 'no-store',
        })
        if (!response.ok) throw Error()
        const { reviews } = await response.json()
        if (!controller.signal.aborted) {
          setReviews(reviews)
          setState('ready')
        }
      } catch {
        if (!controller.signal.aborted) setState('error')
      } finally {
        pending = false
      }
    }
    void refresh()
    const timer = window.setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [retry])
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState('all')
  const visible = reviews.filter(
    (r) =>
      (mode === 'all' || mode === r.mode) &&
      r.title.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const latest = reviews[0]
  return (
    <div className="home">
      <WorkspaceHeader current="Reviews" />
      <main className="home-main">
        <div className="library-heading">
          <h1 id="home-title">Review workspace</h1>
        </div>
        <section
          className="home-hero"
          {...orbitalArt}
          aria-label="Current review"
        >
          <div className="home-hero-copy">
            <span className="feature-label">
              <Icon name={latest ? 'workspace' : 'layers'} />
              {latest ? 'Last active review' : 'Getting started'}
            </span>
            <h2>{latest?.title ?? 'Open your first review'}</h2>
            <p>
              {latest
                ? `${latest.item_count} ${latest.item_count === 1 ? 'item' : 'items'} · Updated ${timestamp.format(new Date(latest.updated_at))}`
                : 'Connect your coding agent to start reviewing plans and code together.'}
            </p>
            <div className="home-hero-actions">
              <a
                data-slot="button"
                className={buttonVariants({ className: 'home-cta' })}
                href={latest ? reviewUrl(latest.id) : '/docs/'}
              >
                {latest ? 'Resume latest review' : 'Get started'}
                <Icon name="arrow" />
              </a>
              {latest && (
                <a
                  className="home-guide-link"
                  href={'/review/' + latest.id + '?view=overview'}
                >
                  View review map
                </a>
              )}
            </div>
          </div>
          <div className="home-art" aria-hidden="true">
            <div className="portal-frame portal-back" />
            <div className="portal-frame portal-middle" />
            <div className="portal-frame portal-front">
              <div className="home-emblem" />
            </div>
          </div>
        </section>
        <div className="home-workspace">
          <section
            className="home-reviews"
            id="open-reviews"
            aria-labelledby="home-reviews-title"
          >
            <div className="home-reviews-heading">
              <h2 id="home-reviews-title">
                Open reviews <span>{reviews.length}</span>
              </h2>
              {reviews.length > 0 && (
                <div className="library-tools">
                  <label>
                    <Icon name="search" size={15} />
                    <Input
                      aria-label="Filter reviews by title"
                      type="search"
                      placeholder="Filter by title"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  <Select
                    size="sm"
                    aria-label="Review mode filter"
                    value={mode}
                    onValueChange={setMode}
                  >
                    <SelectOption value="all">All modes</SelectOption>
                    <SelectOption value="workspace">Workspace</SelectOption>
                    <SelectOption value="session">Session</SelectOption>
                  </Select>
                </div>
              )}
            </div>
            {state === 'loading' && (
              <p className="home-feedback" role="status">
                Loading reviews…
              </p>
            )}
            {state === 'error' && (
              <p className="home-feedback" role="status">
                Couldn’t refresh open reviews.{' '}
                <button onClick={() => setRetry(retry + 1)}>Try again</button>
              </p>
            )}
            {state === 'ready' && !latest && (
              <div className="home-empty">
                <Icon name="layers" size={24} />
                <div>
                  <h3>No open reviews yet</h3>
                  <p>Ask your coding agent to open a review in Janotate.</p>
                </div>
                <a href="/docs/">
                  Setup guide <Icon name="arrow" />
                </a>
              </div>
            )}
            {reviews.length > 0 && (
              <ul className="home-review-list">
                {visible.map((review) => (
                  <li key={review.id} data-mode={review.mode}>
                    <a href={'/review/' + review.id + '?view=overview'}>
                      <span className="home-review-icon">
                        <Icon
                          name={
                            review.mode === 'workspace' ? 'workspace' : 'chat'
                          }
                          size={18}
                        />
                      </span>
                      <span className="home-review-summary">
                        <strong>{review.title}</strong>
                        <span>
                          {review.mode === 'workspace'
                            ? 'Workspace'
                            : 'Session'}
                          <span aria-hidden="true"> · </span>
                          {review.item_count}{' '}
                          {review.item_count === 1 ? 'item' : 'items'}
                        </span>
                      </span>
                      <time dateTime={review.updated_at}>
                        {timestamp.format(new Date(review.updated_at))}
                      </time>
                      <Icon name="arrow" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {reviews.length > 0 && !visible.length && (
              <p className="home-feedback" role="status">
                No matching reviews.{' '}
                <button
                  onClick={() => {
                    setMode('all')
                    setQuery('')
                  }}
                >
                  Clear filters
                </button>
              </p>
            )}
          </section>
          <ConnectAgent />
        </div>
      </main>
    </div>
  )
}
