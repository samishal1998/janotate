import React, { useEffect, useRef, useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { Appearance } from './appearance'
import { VoiceSettings } from './voice-settings'
import { Input } from './components/ui/input'
import { Button } from './components/ui/button'
import { Icon } from './components/icon'

export function WorkspaceHeader({
  current,
  outline,
}: {
  current: 'Reviews' | 'Decision log'
  outline?: { open: boolean; toggle: () => void }
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [reviews, setReviews] = useState<
    { id: string; title: string; item_count: number }[]
  >([])
  const [status, setStatus] = useState('loading')
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open], [role="dialog"]:not([hidden])')
      ) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setQuery('')
    setStatus('loading')
    fetch('/api/reviews/recent', {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (r) => {
        if (!r.ok) throw Error()
        const data = await r.json()
        if (!controller.signal.aborted) {
          setReviews(data.reviews)
          setStatus('ready')
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error')
      })
    return () => controller.abort()
  }, [open])
  const matches = reviews.filter((r) =>
    r.title.toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <header className="workspace-header topbar">
      <a className="wordmark" href="/" aria-label="Janotate home">
        Janotate
      </a>
      <nav aria-label="Workspace navigation">
        <a
          href="/"
          aria-current={current === 'Reviews' ? 'location' : undefined}
        >
          <Icon name="layers" />
          Reviews
        </a>
        <a
          href="/decisions"
          aria-current={current === 'Decision log' ? 'page' : undefined}
        >
          <Icon name="log" />
          Decision log
        </a>
        <a href="/docs/" aria-label="Documentation">
          <Icon name="book" />
          Docs
        </a>
        {outline && (
          <Button
            size="sm"
            variant="ghost"
            aria-label="Menu"
            aria-expanded={outline.open}
            aria-controls="workspace-nav"
            onClick={outline.toggle}
          >
            <Icon name="menu" size={15} />
            Outline
          </Button>
        )}
      </nav>
      <div className="workspace-commands">
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger
            render={<Button variant="outline" size="sm" />}
            aria-label="Find a review"
            className="workspace-search"
          >
            <Icon name="search" />
            <span>Find a review</span>
            <kbd>{/Mac/i.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="finder-backdrop" />
            <Dialog.Popup
              className="review-finder"
              initialFocus={field}
              onKeyDown={(event) => {
                if (
                  event.nativeEvent.isComposing ||
                  event.altKey ||
                  event.metaKey ||
                  event.ctrlKey
                )
                  return
                const links = Array.from(
                  event.currentTarget.querySelectorAll<HTMLAnchorElement>(
                    'li a',
                  ),
                )
                if (!links.length) return
                if (event.key === 'Enter' && event.target === field.current) {
                  event.preventDefault()
                  links[0].click()
                  return
                }
                if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
                event.preventDefault()
                const current = links.indexOf(
                  document.activeElement as HTMLAnchorElement,
                )
                if (current === 0 && event.key === 'ArrowUp')
                  field.current?.focus()
                else
                  links[
                    event.key === 'ArrowDown'
                      ? Math.min(current + 1, links.length - 1)
                      : current === -1
                        ? links.length - 1
                        : current - 1
                  ].focus()
              }}
            >
              <div className="finder-heading">
                <Dialog.Title>Find a review</Dialog.Title>
                <Dialog.Close render={<Button variant="ghost" size="sm" />}>
                  Close
                </Dialog.Close>
              </div>
              <Input
                ref={field}
                aria-label="Search open reviews"
                placeholder="Search by review title…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {status === 'ready' && matches.length > 0 ? (
                <ul>
                  {matches.map((r) => (
                    <li key={r.id}>
                      <a
                        href={
                          '/review/' +
                          encodeURIComponent(r.id) +
                          '?view=overview'
                        }
                      >
                        <Icon name="layers" />
                        <strong>{r.title}</strong>
                        <small>
                          {r.item_count} {r.item_count === 1 ? 'item' : 'items'}
                        </small>
                        <Icon name="arrow" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p role="status">
                  {status === 'error'
                    ? 'Couldn’t load open reviews. Close and reopen to retry.'
                    : status === 'loading'
                      ? 'Loading reviews…'
                      : query
                        ? 'No matching reviews.'
                        : 'No open reviews yet.'}
                </p>
              )}
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
        <Appearance />
        <VoiceSettings />
      </div>
    </header>
  )
}
