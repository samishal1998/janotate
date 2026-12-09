import { Badge } from './components/ui/badge'
import { RadioGroup, RadioChoice } from './components/ui/choice'
import { Select, SelectOption } from './components/ui/select'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from './components/ui/card'
import { Icon, itemIcon } from './components/icon'
import { RichText } from './rich-text'
import { GitHistory } from './git-history'
import { Proposal } from './proposal'
import { Input } from './components/ui/input'
import { Discussion } from './discussion'
import { flatten } from '../../core/src/catalog'
import { dbmlText } from '../../core/src/dbml-patch'
import { Button } from './components/ui/button'
import { Catalog, CodeEditor } from './catalog'
import { HtmlFrame } from './frame'
import { AnnotationMode } from './annotation-tool'
import React, { useState } from 'react'
const SchemaReview = React.lazy(() => import('./schema-review'))
export function Item({ item: i, review, post, stage, visit, studio = false }) {
  const annotating = React.useContext(AnnotationMode)
  const [readerDiscussion, setReaderDiscussion] = useState(true)
  const [studioDiscussion, setStudioDiscussion] = useState(false)
  const discussionVisible = studio ? studioDiscussion : readerDiscussion
  const setDiscussionVisible = studio
    ? setStudioDiscussion
    : setReaderDiscussion
  const [sourceRequest, setSourceRequest] = useState(null)
  const [draft, localDraft] = useState(null),
    [anchor, setAnchor] = useState<{
      type: string
      exact?: string
      path?: string
      prefix?: string
      suffix?: string
    }>(
      i.kind === 'plan'
        ? { type: 'node', path: 'node:' + i.nodes[0].id }
        : { type: 'item' },
    ),
    [pending, setPending] = useState(false)
  React.useLayoutEffect(() => {
    if (!visit) return
    if (visit.thread) setDiscussionVisible(true)
    setAnchor({ ...visit.anchor })
    let target: HTMLElement
    let observer: MutationObserver
    const frame = requestAnimationFrame(() => {
      const section = document.getElementById('item-' + i.id)
      if (!section) return
      function reveal() {
        target = visit.thread
          ? document.getElementById('thread-' + visit.thread)
          : ([
              ...section.querySelectorAll<HTMLElement>('[data-guide-path]'),
            ].find((el) => el.dataset.guidePath === visit.anchor.path) ??
            (visit.anchor.type === 'item' ? section : null))
        if (!target) return false
        if (target instanceof HTMLDetailsElement) target.open = true
        if (!visit.thread && target !== section)
          target.dataset.guideCurrent = 'true'
        target.scrollIntoView({ block: 'nearest' })
        if (visit.thread) target.focus({ preventScroll: true })
        return true
      }
      if (!reveal()) {
        section.scrollIntoView({ block: 'nearest' })
        // The selected panel may load lazily or expose the target after switching variants.
        observer = new MutationObserver(() => {
          if (reveal()) observer.disconnect()
        })
        observer.observe(section, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['data-guide-path'],
        })
      }
    })
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      if (target) delete target.dataset.guideCurrent
    }
  }, [visit, i.id])
  React.useEffect(() => {
    if (!sourceRequest || sourceRequest !== anchor || i.kind !== 'pr_review')
      return
    const section = document.getElementById('item-' + i.id)
    if (!section) return
    const path = CSS.escape(
      sourceRequest.path ?? sourceRequest.section_id ?? '',
    )
    const selector =
      '[data-pr-anchor="' +
      path +
      '"], [data-pr-location="' +
      path +
      '"], [data-guide-path="' +
      path +
      '"]'
    function reveal() {
      const stale = section.querySelector<HTMLElement>('[data-pr-stale]')
      const location = section.querySelector<HTMLElement>(selector)
      const target =
        stale ??
        (sourceRequest.type === 'text'
          ? location?.querySelector<HTMLElement>('mark[data-current="true"]')
          : location)
      if (!target?.getClientRects().length) return false
      if (target.tabIndex < 0) target.tabIndex = -1
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      return true
    }
    // Restoring a location can change the report tab, open a disclosure or page the diff.
    const observer = new MutationObserver(() => {
      if (reveal()) observer.disconnect()
    })
    const frame = requestAnimationFrame(() => {
      if (!reveal())
        observer.observe(section, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: [
            'data-pr-anchor',
            'data-current',
            'open',
            'data-pr-stale',
            'data-pr-location',
          ],
        })
    })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [anchor, sourceRequest, i.id, i.kind])
  function setDraft(v) {
    localDraft(v)
    stage(i.id, i.revision, v)
  }
  const threads = review.comments.filter((c) => c.item_id === i.id)
  const saved =
    i.value === undefined
      ? null
      : i.kind === 'git_history'
        ? i.value
        : i.kind === 'decision'
          ? i.options.some((o) => o.id === i.value)
            ? { option: i.value }
            : { other: i.value }
          : i.kind === 'dbml'
            ? {
                dbmlEdit:
                  typeof i.value === 'string' ? i.value : dbmlText(i, i.value),
              }
            : i.kind === 'code'
              ? { code: i.value }
              : { values: i.value }
  const answer =
    draft ??
    saved ??
    (i.kind === 'git_history'
      ? { format: 'git_plan_v1', base_revision: i.revision, operations: [] }
      : i.kind === 'ranking'
        ? {
            values: Object.fromEntries(
              i.entries.map((e, n) => [e.id, String(n + 1)]),
            ),
          }
        : i.kind === 'range'
          ? {
              values: Object.fromEntries(
                i.scales.map((s) => [s.id, String(s.initial)]),
              ),
            }
          : i.kind === 'plan'
            ? {
                values: Object.fromEntries(
                  flatten(i.nodes).map((n) => [n.id, 'proposed']),
                ),
              }
            : i.kind === 'dbml'
              ? { dbmlEdit: i.source_text }
              : i.kind === 'code'
                ? { code: i.code }
                : i.kind === 'scope_board'
                  ? {
                      values: Object.fromEntries(
                        i.cards.map((c) => [c.id, c.column]),
                      ),
                    }
                  : null)
  async function send(action, value) {
    setPending(true)
    try {
      if (await post(i.id, action, value)) {
        if (action === 'answer') setDraft(null)
        return true
      }
    } finally {
      setPending(false)
    }
  }
  function pickAnchor(next, { focusComposer = true } = {}) {
    setAnchor(next)
    if (focusComposer) setDiscussionVisible(true)
    if (
      open &&
      focusComposer &&
      (annotating || i.kind === 'pr_review') &&
      next.type !== 'item'
    )
      requestAnimationFrame(() =>
        document.getElementById('comment-' + i.id)?.focus(),
      )
  }
  function selection(event) {
    if (
      (event.target as Element).closest(
        'input, textarea, select, [contenteditable="true"]',
      )
    )
      return
    const sel = window.getSelection()
    if (!sel?.rangeCount || sel.isCollapsed) return
    const range = sel.getRangeAt(0),
      container = event.currentTarget
    if (!container.contains(range.commonAncestorContainer)) return
    const before = range.cloneRange(),
      after = range.cloneRange()
    before.selectNodeContents(container)
    before.setEnd(range.startContainer, range.startOffset)
    after.selectNodeContents(container)
    after.setStart(range.endContainer, range.endOffset)
    pickAnchor({
      type: 'text',
      exact: range.toString(),
      prefix: before.toString().slice(-48),
      suffix: after.toString().slice(0, 48),
    })
  }
  const open = review.state === 'open'
  const titleInReviewHeading =
    studio || (review.items.length === 1 && i.title === review.title)
  function rowValue(key, value) {
    setDraft({ values: { ...answer?.values, [key]: value } })
  }
  return (
    <section
      id={'item-' + i.id}
      className={'review-item kind-' + i.kind}
      data-annotating={annotating || undefined}
    >
      <fieldset
        disabled={
          pending ||
          (!open &&
            ![
              'git_history',
              'plan',
              'code',
              'diff',
              'diagram',
              'proposal',
              'dbml',
              'lottie',
              'pr_review',
            ].includes(i.kind))
        }
      >
        <legend className="sr-only">{i.title}</legend>
        <div className="item-grid" data-discussion={discussionVisible}>
          <Card className="question-card">
            <CardHeader data-compact={titleInReviewHeading}>
              <div className="item-meta">
                <Badge
                  variant="secondary"
                  className="kind-chip"
                  render={<a href={'/docs/interfaces/' + i.kind + '/'} />}
                >
                  <Icon name={itemIcon(i.kind)} />
                  {i.kind === 'dbml'
                    ? 'DBML'
                    : i.kind === 'pr_review'
                      ? 'PR review'
                      : i.kind.replaceAll('_', ' ')}
                </Badge>
                <Button
                  className="discussion-toggle"
                  size="icon-xs"
                  variant="ghost"
                  title={
                    discussionVisible ? 'Hide discussion' : 'Show discussion'
                  }
                  aria-label={
                    (discussionVisible
                      ? 'Hide discussion for '
                      : 'Show discussion for ') + i.title
                  }
                  aria-expanded={discussionVisible}
                  aria-controls={'discussion-' + i.id}
                  onClick={() => setDiscussionVisible(!discussionVisible)}
                >
                  <Icon name="chat" />
                </Button>
                <span
                  className="item-state"
                  data-state={i.skipped ? 'skipped' : i.status}
                >
                  {i.skipped
                    ? 'Skipped'
                    : i.status === 'asked'
                      ? 'Needs answer'
                      : i.status}
                </span>
              </div>
              <CardTitle
                className={titleInReviewHeading ? 'sr-only' : undefined}
              >
                <h2>{i.title}</h2>
              </CardTitle>
              <div className="source">
                <Icon name="cpu" />
                {i.source?.by === 'user' ? 'Reviewer' : 'Coding agent'}{' '}
                <span>·</span> {i.source?.basis ?? 'unverified'}
              </div>
            </CardHeader>
            <CardContent>
              <div
                onMouseUp={
                  [
                    'html',
                    'proposal',
                    'pr_review',
                    'ranking',
                    'range',
                    'lottie',
                    'dbml',
                    'diagram',
                  ].includes(i.kind)
                    ? undefined
                    : selection
                }
              >
                {i.context && (
                  <div className="rich-text review-context">
                    <RichText source={i.context} />
                  </div>
                )}
                {i.kind === 'decision' && i.prompt && (
                  <div className="rich-text decision-prompt">
                    <RichText source={i.prompt} />
                  </div>
                )}
                {i.content && (
                  <div className="rich-text review-evidence">
                    <RichText content={i.content} />
                  </div>
                )}
                {i.kind === 'decision' && (
                  <>
                    <RadioGroup
                      aria-label={i.title}
                      disabled={!open}
                      value={
                        answer?.option ??
                        (!answer && i.status === 'defaulted' ? i.default : null)
                      }
                      onValueChange={(option) => {
                        setDraft({ option })
                        send('answer', { option })
                      }}
                    >
                      {i.options.map((o) => (
                        <div
                          className="option"
                          data-guide-path={'option:' + o.id}
                          key={o.id}
                          onClickCapture={(event) => {
                            if (!annotating) return
                            event.preventDefault()
                            event.stopPropagation()
                            if (window.getSelection()?.isCollapsed)
                              pickAnchor({
                                type: 'node',
                                path: 'option:' + o.id,
                              })
                          }}
                        >
                          <label>
                            <span className="option-heading">
                              <RadioChoice
                                value={o.id}
                                aria-labelledby={i.id + '-choice-' + o.id}
                                aria-describedby={[
                                  o.recommended &&
                                    i.id + '-recommended-' + o.id,
                                  i.id + '-detail-' + o.id,
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              />
                              <span id={i.id + '-choice-' + o.id}>
                                {o.label}
                              </span>
                            </span>
                            {o.recommended && (
                              <Badge
                                variant="secondary"
                                id={i.id + '-recommended-' + o.id}
                                className="recommended"
                              >
                                <Icon name="spark" size={12} />
                                Recommended
                              </Badge>
                            )}
                            <div
                              id={i.id + '-detail-' + o.id}
                              className="rich-text option-tradeoffs"
                            >
                              <RichText
                                source={o.tradeoffs}
                                content={o.content}
                              />
                            </div>
                          </label>
                          {open && (
                            <button
                              className="annotation"
                              title={'Comment on ' + o.label}
                              aria-label={'Comment on ' + o.label}
                              onClick={() =>
                                pickAnchor({
                                  type: 'node',
                                  path: 'option:' + o.id,
                                })
                              }
                            >
                              <Icon name="chat" size={15} />
                            </button>
                          )}
                        </div>
                      ))}
                    </RadioGroup>
                    {i.allow_other !== false && (open || answer?.other) && (
                      <label data-guide-path="other">
                        Other{' '}
                        <Input
                          placeholder="Write another answer"
                          value={answer?.other ?? ''}
                          onChange={(e) => setDraft({ other: e.target.value })}
                        />
                      </label>
                    )}
                  </>
                )}
                {i.kind === 'git_history' && (
                  <GitHistory
                    item={i}
                    answer={answer}
                    change={setDraft}
                    open={open}
                  />
                )}
                {i.kind === 'dbml' && (
                  <React.Suspense fallback={<p>Opening schema…</p>}>
                    <SchemaReview
                      guideVisit={visit}
                      item={i}
                      source={answer.dbmlEdit ?? answer.code}
                      change={(dbmlEdit) => setDraft({ dbmlEdit })}
                      open={open}
                      anchor={pickAnchor}
                      selection={anchor}
                    />
                  </React.Suspense>
                )}
                {i.kind === 'code' && (
                  <React.Suspense fallback={<pre>{answer.code}</pre>}>
                    <CodeEditor
                      filename={i.filename}
                      language={i.language}
                      keywords={i.keywords}
                      value={answer.code}
                      readOnly={!open || pending}
                      change={(code) => setDraft({ code })}
                    />
                  </React.Suspense>
                )}
                <Catalog
                  open={open}
                  selection={anchor}
                  threads={threads}
                  item={i}
                  values={answer?.values ?? {}}
                  change={(values) => setDraft({ values })}
                  anchor={pickAnchor}
                />
                {i.kind === 'html' && i.display_only && (
                  <Proposal
                    item={{
                      ...i,
                      sections: [
                        { id: 'content', label: i.title, body: i.html },
                      ],
                    }}
                    selection={anchor}
                    anchor={pickAnchor}
                    threads={threads}
                    open={open}
                  />
                )}
                {i.kind === 'html' &&
                  !i.display_only &&
                  (open ? (
                    <HtmlFrame review={review.id} item={i.id} />
                  ) : (
                    <pre>{JSON.stringify(i.value, null, 2)}</pre>
                  ))}
                {i.kind === 'claim' &&
                  i.claims.map((c) => (
                    <label
                      key={c.id}
                      className="select-field"
                      data-guide-path={'claim:' + c.id}
                    >
                      <span>
                        {c.label} {c.evidence}
                      </span>
                      <Select
                        value={answer?.values?.[c.id] ?? ''}
                        onValueChange={(value) => rowValue(c.id, value)}
                      >
                        <SelectOption value="">Choose state</SelectOption>
                        {['verified', 'wrong', 'research'].map((s) => (
                          <SelectOption key={s}>{s}</SelectOption>
                        ))}
                      </Select>
                    </label>
                  ))}
                {i.kind === 'defaults' &&
                  i.defaults.map((d) => (
                    <label key={d.id} data-guide-path={'default:' + d.id}>
                      {d.label}
                      <Input
                        placeholder={d.value}
                        value={answer?.values?.[d.id] ?? d.value}
                        onChange={(e) =>
                          setDraft({
                            values: {
                              ...Object.fromEntries(
                                i.defaults.map((e) => [e.id, e.value]),
                              ),
                              ...answer?.values,
                              [d.id]: e.target.value,
                            },
                          })
                        }
                      />
                    </label>
                  ))}
              </div>
              {i.evidence?.map((e, n) => (
                <p key={n}>{e.url ? <a href={e.url}>{e.label}</a> : e.label}</p>
              ))}
            </CardContent>
            {open && i.kind !== 'html' && (
              <CardFooter>
                <Button
                  variant="secondary"
                  onClick={() =>
                    send(
                      'answer',
                      answer ??
                        (i.kind === 'defaults'
                          ? {
                              values: Object.fromEntries(
                                i.defaults.map((e) => [e.id, e.value]),
                              ),
                            }
                          : i.default
                            ? { option: i.default }
                            : null),
                    )
                  }
                >
                  {i.kind === 'dbml' ? 'Save patch' : 'Save answer'}
                </Button>
                <Button variant="ghost" onClick={() => send('answer', null)}>
                  Skip item
                </Button>
              </CardFooter>
            )}
          </Card>
          <Discussion
            visible={discussionVisible}
            item={i}
            anchor={anchor}
            setAnchor={(location) => {
              setAnchor({ ...location })
            }}
            showSource={(location) => {
              const next = { ...location }
              setAnchor(next)
              setSourceRequest(next)
            }}
            comments={threads}
            open={open}
            send={send}
          />
        </div>
      </fieldset>
    </section>
  )
}
