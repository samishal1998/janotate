import { orbitalArt } from './orbital-art'
import { ReviewStudio } from './review-studio'
import { GuidedConversation } from './guided-conversation'
import { ToggleGroup, ToggleGroupItem } from './components/ui/toggle-group'
import { Badge } from './components/ui/badge'
import { Input } from './components/ui/input'
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { dbmlPatch } from '../../core/src/dbml-patch'
import './theme.css'
import { Button } from './components/ui/button'
import { EndReview } from './end-review'
import { Home } from './home'
import { AnnotationMode, AnnotationTool } from './annotation-tool'
import { Journey } from './journey'
import { ReadAloudProvider } from './read-aloud'
import { Item } from './item'
import { Icon, itemIcon } from './components/icon'
import { WorkspaceHeader } from './workspace-header'
import { ReviewOverview } from './review-overview'
import './workspace-design.css'
import './space-theme.css'
import { DecisionLog } from './log'
import { groupThreads, threadLocation } from './discussion'
const mobileHeader = matchMedia('(max-width: 700px)')
function subscribeHeader(change: () => void) {
  mobileHeader.addEventListener('change', change)
  return () => mobileHeader.removeEventListener('change', change)
}
function ReviewPanel({ hidden, focused, children }) {
  const panel = useRef<HTMLDivElement>(null)
  const wasHidden = useRef(hidden)
  const [visited, setVisited] = useState(!hidden)
  useEffect(() => {
    const entering = wasHidden.current && !hidden && focused
    wasHidden.current = hidden
    if (!hidden) setVisited(true)
    if (
      entering &&
      matchMedia('(prefers-reduced-motion: no-preference)').matches
    ) {
      const reveal = panel.current?.animate(
        [
          { opacity: 0.65, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 165, easing: 'ease-out' },
      )
      return () => reveal?.cancel()
    }
  }, [hidden, focused])
  return (
    <div ref={panel} hidden={hidden}>
      {(!hidden || visited) && children}
    </div>
  )
}
function App() {
  const narrow = useSyncExternalStore(
    subscribeHeader,
    () => mobileHeader.matches,
  )
  const id = location.pathname.split('/')[2],
    api = '/api/review/' + id
  const [review, setReview] = useState(null),
    [answers, setAnswers] = useState({}),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [connection, setConnection] = useState('Connecting…')
  const reviewHeading = useRef<HTMLHeadingElement>(null)
  function receive(data) {
    setReview((prev) => (prev?.version > data.version ? prev : data))
  }
  async function load() {
    const r = await fetch(api)
    if (!r.ok) throw Error('Review unavailable')
    receive(await r.json())
  }
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    let timer,
      version,
      retry = 500
    async function refresh() {
      try {
        const r = await fetch(
          api + (version === undefined ? '' : '?since=' + version),
          {
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(35000),
            ]),
            cache: 'no-store',
          },
        )
        if (r.status === 404) {
          setReview(null)
          setConnection('Missing')
          return
        }
        if (!r.ok) throw Error('Review unavailable')
        if (r.status !== 204) {
          const snapshot = await r.json()
          if (controller.signal.aborted) return
          receive(snapshot)
          version = snapshot.version
          if (snapshot.state !== 'open') {
            setConnection('')
            return
          }
        }
        setConnection('Connected')
        retry = 500
        timer = setTimeout(refresh, version === undefined ? 2000 : 0)
      } catch {
        if (controller.signal.aborted) return
        setConnection('Reconnecting…')
        timer = setTimeout(refresh, retry)
        retry = Math.min(retry * 2, 10000)
      }
    }
    refresh()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [id])
  function stage(key, revision, value) {
    setAnswers((old) => ({ ...old, [key]: { revision, value } }))
  }
  function answerPayload(item, value) {
    return item?.kind === 'dbml' && value && 'dbmlEdit' in value
      ? dbmlPatch(item, value.dbmlEdit)
      : value
  }
  async function post(key, action, value) {
    setBusy(true)
    setError('')
    try {
      const r = await fetch(api + '/items/' + key + '/' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          action === 'answer'
            ? answerPayload(
                review.items.find((i) => i.id === key),
                value,
              )
            : value,
        ),
      })
      const data = await r.json()
      if (!r.ok) throw Error(data.error)
      receive(data)
      return true
    } catch (e) {
      setError(e.message)
      return false
    } finally {
      setBusy(false)
    }
  }
  async function cancel() {
    setBusy(true)
    try {
      const r = await fetch(api + '/cancel', { method: 'POST' })
      if (!r.ok) throw Error('Could not cancel review')
      receive(await r.json())
      setAnswers({})
      setError('')
      requestAnimationFrame(() =>
        reviewHeading.current?.focus({ preventScroll: true }),
      )
    } finally {
      setBusy(false)
    }
  }
  async function submit() {
    setBusy(true)
    setError('')
    try {
      const staged = Object.fromEntries(
        review.items
          .filter(
            (i) =>
              answers[i.id]?.revision === i.revision &&
              answers[i.id]?.value != null,
          )
          .map((i) => [i.id, answerPayload(i, answers[i.id].value)]),
      )
      const response = await fetch(api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(staged),
      })
      if (!response.ok) throw Error((await response.json()).error)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const [visit, setVisit] = useState(null)
  function follow(stop) {
    setSurface('items')
    setFocused(stop.item)
    setVisit({ ...stop })
  }

  const open = review?.state === 'open'
  const [navOpen, setNavOpen] = useState(false)
  const [wideEditor, setWideEditor] = useState(false)
  const [threadSearch, setThreadSearch] = useState('')
  const [activeItem, setActiveItem] = useState('')
  const [annotating, setAnnotating] = useState(false)
  const [focusMode, setFocusMode] = useState(
    () => new URLSearchParams(location.search).get('view') === 'focus',
  )
  const [focused, setFocused] = useState(() =>
    location.hash.replace(/^#item-/, ''),
  )
  const itemsButton = useRef<HTMLButtonElement>(null)
  const [chosenSurface, setSurface] = useState<string | null>(() =>
      new URLSearchParams(location.search).get('view') === 'overview'
        ? 'overview'
        : null,
    ),
    [filter, setFilter] = useState('')
  const surface =
    chosenSurface ??
    (review?.items[0]?.guide && !location.hash && !focusMode
      ? 'guide'
      : 'items')
  const focusedIndex = Math.max(
    0,
    review?.items.findIndex((i) => i.id === focused) ?? 0,
  )
  const shown = review?.items[focusedIndex]
  const threads = groupThreads(review?.comments ?? []).sort(
    (a, b) => b.at(-1).cursor - a.at(-1).cursor,
  )
  const matchingThreads = threads.filter((thread) => {
    const term = threadSearch.trim().toLowerCase()
    const item = review.items.find((i) => i.id === thread[0].item_id)
    return (
      !term ||
      item?.title.toLowerCase().includes(term) ||
      thread.some((c) => c.body.toLowerCase().includes(term))
    )
  })
  const filteredItems =
    review?.items.filter((i) =>
      (i.title + ' ' + i.kind + ' ' + (i.group ?? ''))
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
    ) ?? []
  const outlineGroups = new Map<string, typeof filteredItems>()
  for (const item of filteredItems) {
    const group = item.group ?? ''
    if (!outlineGroups.has(group)) outlineGroups.set(group, [])
    outlineGroups.get(group).push(item)
  }
  function showItem(key) {
    setSurface('items')
    setFocused(key)
    setNavOpen(false)
    requestAnimationFrame(() => {
      const target = focusMode
        ? document.querySelector('.review-toolbar')
        : document.getElementById('item-' + key)
      target?.scrollIntoView({ block: 'start' })
    })
  }
  useEffect(() => {
    function hash() {
      if (location.hash.startsWith('#item-')) showItem(location.hash.slice(6))
      if (location.hash.startsWith('#ref-')) {
        const [key, ...segments] = location.hash.slice(5).split('/')
        let section: string
        try {
          section = decodeURIComponent(segments.join('/'))
        } catch {
          return
        }
        const item = review?.items.find((i) => i.key === key)
        if (!item) return
        showItem(item.id)
        if (section)
          requestAnimationFrame(() =>
            document
              .getElementById('item-' + item.id)
              ?.querySelector('[data-section="' + CSS.escape(section) + '"]')
              ?.scrollIntoView({ block: 'center' }),
          )
      }
    }
    if (location.hash.startsWith('#ref-')) hash()
    window.addEventListener('hashchange', hash)
    return () => window.removeEventListener('hashchange', hash)
  }, [review?.id, focusMode])

  useEffect(() => {
    if (!review?.id || focusMode || surface !== 'items') return
    const items = Array.from(
      document.querySelectorAll<HTMLElement>('.review-item'),
    )
    let frame = 0
    function update() {
      frame = 0
      const active =
        items.find(
          (el) =>
            el.getBoundingClientRect().bottom >
            Math.min(innerHeight * 0.25, 160),
        ) ?? items.at(-1)
      setActiveItem(active?.id ?? '')
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', scroll)
      cancelAnimationFrame(frame)
    }
  }, [
    focusMode,
    surface,
    review?.id,
    review?.items.map((i) => i.revision).join(','),
  ])
  const answered =
    review?.items.filter((i) => i.value !== undefined || i.skipped).length ?? 0
  return (
    <ReadAloudProvider
      reviewId={id}
      destination={[surface, focusMode, focused].join('/')}
      visit={visit}
    >
      <WorkspaceHeader
        current={id ? 'Reviews' : 'Decision log'}
        outline={
          narrow && review
            ? { open: navOpen, toggle: () => setNavOpen(!navOpen) }
            : undefined
        }
      />
      <aside
        className="rail"
        data-surface={surface}
        data-hidden={(review && wideEditor && !narrow) || undefined}
      >
        <nav id="workspace-nav" className={navOpen ? 'expanded' : ''}>
          {review && (
            <div className="item-outline">
              {review.items.length > 5 && (
                <label className="outline-search">
                  <Icon name="search" />
                  <Input
                    aria-label="Find a review item"
                    placeholder="Find an item"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  />
                </label>
              )}
              <div className="nav-label">
                Review outline <span>{review.items.length}</span>
              </div>
              {filter.trim() && !filteredItems.length && (
                <div className="outline-empty" role="status">
                  No matching items.{' '}
                  <button onClick={() => setFilter('')}>Clear search</button>
                </div>
              )}
              {Array.from(outlineGroups, ([group, items]) => (
                <div key={group}>
                  {group && <div className="outline-group">{group}</div>}
                  {items.map((i) => (
                    <a
                      key={i.id}
                      aria-current={
                        (surface === 'guide' && shown?.id === i.id) ||
                        (surface === 'items' &&
                          (focusMode
                            ? shown?.id === i.id
                            : activeItem === 'item-' + i.id))
                          ? 'location'
                          : undefined
                      }
                      data-kind={i.kind}
                      href={i.key ? '#ref-' + i.key : '#item-' + i.id}
                      onClick={(event) => {
                        if (
                          event.ctrlKey ||
                          event.metaKey ||
                          event.shiftKey ||
                          event.altKey
                        )
                          return
                        if (surface === 'guide') {
                          event.preventDefault()
                          setFocused(i.id)
                          setNavOpen(false)
                        } else showItem(i.id)
                      }}
                    >
                      <span className="outline-kind">
                        <Icon name={itemIcon(i.kind)} size={16} />
                      </span>
                      {review.items.length > 1 && (
                        <span>{review.items.indexOf(i) + 1}.</span>
                      )}
                      <span className="outline-title">{i.title}</span>
                      {(i.value !== undefined || i.skipped) && (
                        <span
                          className="outline-result"
                          aria-label={i.skipped ? 'Skipped' : 'Reviewed'}
                          title={i.skipped ? 'Skipped' : 'Reviewed'}
                        >
                          <Icon
                            name={i.skipped ? 'arrow' : 'check'}
                            size={13}
                          />
                        </span>
                      )}
                    </a>
                  ))}
                </div>
              ))}
            </div>
          )}
        </nav>
        {review && (
          <Journey
            review={review}
            answers={answers}
            visibleItem={
              surface !== 'items' ? '' : focusMode ? shown?.id : null
            }
            onVisit={follow}
          />
        )}
      </aside>
      <div className="canvas" data-focus={focusMode && surface === 'items'}>
        <main id="review">
          {!id && <DecisionLog />}
          {review && (
            <>
              <header className="review-summary" {...orbitalArt}>
                <div className="review-path">
                  <a href="/">Reviews</a>
                  <Icon name="chevron-right" size={12} />
                  <span>
                    {review.mode === 'workspace'
                      ? 'Project review'
                      : 'Session review'}
                  </span>
                </div>
                <div className="review-heading">
                  <div className="review-title-line">
                    {!narrow && (
                      <Button
                        size="icon-sm"
                        variant="outline"
                        aria-label={
                          wideEditor ? 'Show sidebar' : 'Hide sidebar'
                        }
                        title={wideEditor ? 'Show sidebar' : 'Hide sidebar'}
                        aria-expanded={!wideEditor}
                        aria-controls="workspace-nav"
                        onClick={() => setWideEditor(!wideEditor)}
                      >
                        <Icon name="sidebar" />
                      </Button>
                    )}
                    <h1 tabIndex={-1} ref={reviewHeading}>
                      {review.title}
                    </h1>
                  </div>
                  {open && (
                    <div className="review-actions">
                      <Button
                        size="lg"
                        className="submit"
                        disabled={busy}
                        onClick={submit}
                      >
                        Submit review <Icon name="arrow" />
                      </Button>
                      <EndReview busy={busy} onEnd={cancel} />
                    </div>
                  )}
                </div>
                <div className="meta">
                  <span
                    className="state"
                    data-state={review.state}
                    role="status"
                  >
                    <i />
                    {open
                      ? 'Open for review'
                      : review.state === 'done'
                        ? 'Review submitted'
                        : review.state === 'cancelled'
                          ? 'Ended without submission'
                          : 'Expired'}
                  </span>
                  {review.mode === 'session' && <span>Session</span>}
                  <span className="review-progress">
                    <progress
                      aria-label="Review progress"
                      value={answered}
                      max={review.items.length}
                    />
                    {answered} of {review.items.length} reviewed
                  </span>
                  {connection && open && (
                    <span
                      className="connection"
                      data-connected={connection === 'Connected'}
                      title={`Review server: ${connection}`}
                      role="status"
                    >
                      <span>{connection}</span>
                    </span>
                  )}
                </div>
              </header>
              <div
                className="review-toolbar"
                data-single-item={review.items.length === 1}
              >
                <div className="items-bar studio-bar">
                  <ToggleGroup
                    className="studio-tabs"
                    aria-label="Review views"
                    size="sm"
                    spacing={1}
                    value={[surface]}
                    onValueChange={([view]) => view && setSurface(view)}
                  >
                    <ToggleGroupItem value="overview">
                      <Icon name="board" />
                      Overview
                    </ToggleGroupItem>
                    <ToggleGroupItem ref={itemsButton} value="items">
                      <Icon name="layers" /> Items
                    </ToggleGroupItem>
                    <ToggleGroupItem value="guide">
                      <Icon name="cpu" /> Guide
                    </ToggleGroupItem>
                    <ToggleGroupItem value="threads">
                      <Icon name="chat" /> Threads{' '}
                      <Badge variant="secondary">{threads.length}</Badge>
                    </ToggleGroupItem>
                  </ToggleGroup>
                </div>
                {surface === 'items' && (
                  <div className="reader-tools">
                    {review.items.length > 1 && (
                      <ToggleGroup
                        className="layout-switch"
                        size="sm"
                        spacing={0}
                        variant="outline"
                        aria-label="Reading layout"
                        value={[focusMode ? 'focus' : 'all']}
                        onValueChange={([layout]) => {
                          if (!layout) return
                          if (layout === 'focus')
                            setFocused(
                              activeItem.replace('item-', '') || shown?.id,
                            )
                          setFocusMode(layout === 'focus')
                        }}
                      >
                        <ToggleGroupItem value="all" aria-label="All items">
                          All<span className="layout-detail"> items</span>
                        </ToggleGroupItem>
                        <ToggleGroupItem value="focus" aria-label="Focus item">
                          Focus<span className="layout-detail"> item</span>
                        </ToggleGroupItem>
                      </ToggleGroup>
                    )}
                    {open && (
                      <AnnotationTool
                        active={annotating}
                        onChange={setAnnotating}
                      />
                    )}
                    {focusMode && review.items.length > 1 && (
                      <div className="reader-pager">
                        <Button
                          size="icon-sm"
                          variant="outline"
                          aria-label="Previous review item"
                          disabled={focusedIndex === 0}
                          onClick={() =>
                            showItem(review.items[focusedIndex - 1].id)
                          }
                        >
                          <Icon name="arrow" className="previous-arrow" />
                        </Button>
                        <span>
                          {focusedIndex + 1} / {review.items.length}
                        </span>
                        <Button
                          size="icon-sm"
                          variant="outline"
                          aria-label="Next review item"
                          disabled={focusedIndex === review.items.length - 1}
                          onClick={() =>
                            showItem(review.items[focusedIndex + 1].id)
                          }
                        >
                          <Icon name="arrow" />
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {surface === 'overview' && (
                <ReviewOverview
                  review={review}
                  threads={threads}
                  onItem={(key) => {
                    setFocusMode(true)
                    showItem(key)
                  }}
                  onThread={follow}
                />
              )}
              {surface === 'threads' && (
                <section className="thread-inbox">
                  <header className="inbox-heading">
                    <h2>Review discussion</h2>
                    {threads.length > 0 && (
                      <label>
                        <Icon name="search" size={15} />
                        <Input
                          type="search"
                          aria-label="Search discussion"
                          placeholder="Find a message or item"
                          value={threadSearch}
                          onChange={(event) =>
                            setThreadSearch(event.target.value)
                          }
                        />
                      </label>
                    )}
                  </header>
                  {threads.length === 0 ? (
                    <div className="discussion-empty">
                      <Icon name="chat" size={22} />
                      <div>
                        <h3>No threads yet</h3>
                        <p>
                          {review.state === 'open'
                            ? 'Choose an item, then select a passage or use its comment button.'
                            : 'This review closed without a discussion.'}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSurface('items')
                            itemsButton.current?.focus()
                          }}
                        >
                          View items <Icon name="arrow" size={14} />
                        </Button>
                      </div>
                    </div>
                  ) : !matchingThreads.length ? (
                    <p role="status">
                      No matching threads.{' '}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setThreadSearch('')}
                      >
                        Clear search
                      </Button>
                    </p>
                  ) : (
                    matchingThreads.map((thread) => {
                      const c = thread[0]
                      const item = review.items.find((i) => i.id === c.item_id)
                      const last = thread.at(-1)
                      const replies = thread.length - 1
                      return (
                        <button
                          key={c.id}
                          onClick={() =>
                            follow({
                              item: c.item_id,
                              thread: c.id,
                              anchor: c.anchor,
                            })
                          }
                        >
                          <Icon name={itemIcon(item?.kind)} />
                          <div>
                            <small>
                              {item.title} · {threadLocation(item, c.anchor)}
                            </small>
                            <strong>{c.body}</strong>
                            {replies > 0 && (
                              <span className="inbox-preview">
                                <Icon
                                  name={
                                    last.author === 'agent' ? 'cpu' : 'chat'
                                  }
                                  size={13}
                                />
                                <span>
                                  {last.author === 'agent'
                                    ? 'Coding agent'
                                    : 'Reviewer'}{' '}
                                  · {last.body}
                                </span>
                              </span>
                            )}
                          </div>
                          {replies > 0 && (
                            <span className="inbox-replies">
                              {replies} {replies === 1 ? 'reply' : 'replies'}
                            </span>
                          )}
                          <Icon name="arrow" />
                        </button>
                      )
                    })
                  )}
                </section>
              )}
              <ReviewStudio
                active={surface === 'guide'}
                shown={shown}
                items={review.items}
                index={focusedIndex}
                choose={setFocused}
                expand={() => {
                  setFocusMode(true)
                  showItem(shown.id)
                }}
                open={open}
                annotating={annotating}
                setAnnotating={setAnnotating}
                conversation={
                  shown && (
                    <ReviewPanel hidden={surface !== 'guide'} focused={false}>
                      <GuidedConversation
                        review={review}
                        item={shown}
                        busy={busy}
                        post={post}
                      />
                    </ReviewPanel>
                  )
                }
              >
                <AnnotationMode.Provider
                  value={open && surface !== 'threads' && annotating}
                >
                  {review.items.map((i) => (
                    <ReviewPanel
                      key={i.id}
                      focused={focusMode && surface === 'items'}
                      hidden={
                        (surface !== 'items' && surface !== 'guide') ||
                        ((surface === 'guide' || focusMode) &&
                          shown?.id !== i.id)
                      }
                    >
                      <Item
                        visit={visit?.item === i.id ? visit : null}
                        key={i.id + ':' + i.revision + ':' + review.state}
                        studio={surface === 'guide'}
                        item={i}
                        review={review}
                        post={post}
                        stage={stage}
                      />
                    </ReviewPanel>
                  ))}
                </AnnotationMode.Provider>
              </ReviewStudio>
            </>
          )}
          {id && !review && connection === 'Missing' && (
            <section className="review-missing">
              <Icon name="workspace" size={24} />
              <h1>Review unavailable</h1>
              <p>
                This workspace has no review at that link. A session review ends
                when its server stops.
              </p>
              <a href="/">
                View open reviews <Icon name="arrow" />
              </a>
            </section>
          )}
          {id && !review && connection !== 'Missing' && (
            <p role="status">
              {connection === 'Reconnecting…'
                ? 'Review unavailable. Retrying connection…'
                : 'Opening review…'}
            </p>
          )}
          {error && <p role="alert">{error}</p>}
        </main>
      </div>
    </ReadAloudProvider>
  )
}
createRoot(document.getElementById('root')).render(
  location.pathname === '/' ? <Home /> : <App />,
)
