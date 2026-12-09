import React, { useState } from 'react'
import { Icon, itemIcon } from './components/icon'
import { ToggleGroup, ToggleGroupItem } from './components/ui/toggle-group'
import { historyTree } from '../../core/src/git-plan'
import { gitTreeRows } from './git-tree-layout'
import { threadLocation } from './discussion'

function ArtifactPreview({ item }) {
  if (item.kind === 'git_history') {
    const rows = gitTreeRows(
      historyTree(item.snapshot, item.value?.operations ?? []),
      item.snapshot.base,
      true,
    )
    const shown = rows.slice(0, 5)
    const points = new Map(
      rows.map((r, i) => [r.id, { x: 10 + (r.lane % 5) * 6, y: 10 + i * 20 }]),
    )
    return (
      <span className="map-preview preview-git">
        <svg width="48" height={shown.length * 20} aria-hidden="true">
          {shown.map((r) => {
            const p = points.get(r.id),
              parent = points.get(r.parent)
            return (
              <g key={r.id} data-lane={r.lane % 3}>
                {parent && (
                  <path
                    d={`M${p.x} ${p.y} V${parent.y - 6} Q${p.x} ${parent.y} ${parent.x} ${parent.y}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                )}
                <circle cx={p.x} cy={p.y} r="3" fill="currentColor" />
              </g>
            )
          })}
        </svg>
        <span>
          {shown.map((r) => (
            <code key={r.id} data-lane={r.lane % 3}>
              {r.ref?.replace('refs/heads/', '') ?? 'Shared base'}
            </code>
          ))}
        </span>
      </span>
    )
  }
  const code = item.code ?? item.source_text ?? item.steps?.[0]?.patch
  if (typeof code === 'string')
    return (
      <span className="map-preview preview-code">
        <small>
          {item.filename ?? item.steps?.[0]?.label ?? item.language}
        </small>
        {code
          .split('\n')
          .slice(0, 5)
          .map((line, i) => (
            <code key={i} data-sign={line[0]}>
              {line || ' '}
            </code>
          ))}
      </span>
    )
  const parts = item.sections ?? item.nodes ?? item.options ?? item.steps
  if (Array.isArray(parts) && parts.some((p) => typeof p.label === 'string'))
    return (
      <span className="map-preview preview-outline">
        {parts.slice(0, 3).map((p, i) => (
          <span key={i}>
            <Icon name={item.kind === 'decision' ? 'item' : 'log'} size={13} />
            <span>
              <b>{p.label}</b>
              {typeof (p.body ?? p.description) === 'string' && (
                <small>{p.body ?? p.description}</small>
              )}
            </span>
          </span>
        ))}
      </span>
    )
  const summary = [
    item.context,
    item.prompt,
    item.guide,
    item.description,
  ].find((v) => typeof v === 'string' && v.trim())
  return summary ? (
    <span className="map-preview preview-prose">{summary}</span>
  ) : null
}
export function ReviewOverview({ review, threads, onItem, onThread }) {
  const [filter, setFilter] = useState('all')
  const done = (item) => item.skipped || item.value !== undefined
  const outstanding = review.items.filter((i) => !done(i))
  const items = filter === 'pending' ? outstanding : review.items
  const groups = new Map<string, typeof items>()
  for (const item of items) {
    const key = item.group ?? ''
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  }
  return (
    <section className="review-overview" aria-label="Review overview">
      <div className="overview-index">
        <header>
          <h2>Review map</h2>
          <ToggleGroup
            size="sm"
            aria-label="Filter review map"
            value={[filter]}
            onValueChange={([v]) => v && setFilter(v)}
          >
            <ToggleGroupItem value="all">
              All {review.items.length}
            </ToggleGroupItem>
            <ToggleGroupItem value="pending">
              Remaining {outstanding.length}
            </ToggleGroupItem>
          </ToggleGroup>
        </header>
        {Array.from(groups, ([group, entries]) => (
          <section className="map-section" key={group}>
            {group && <h3>{group}</h3>}
            {entries.map((item) => (
              <button
                type="button"
                className="map-entry"
                data-genre={
                  ['proposal', 'plan', 'digest', 'claim', 'defaults'].includes(
                    item.kind,
                  )
                    ? 'document'
                    : 'artifact'
                }
                key={item.id}
                onClick={() => onItem(item.id)}
              >
                <span className="map-entry-top">
                  <span className="map-glyph" data-kind={item.kind}>
                    <Icon name={itemIcon(item.kind)} size={17} />
                  </span>
                  <span>{item.kind.replaceAll('_', ' ')}</span>
                  <span className="map-number">
                    {String(review.items.indexOf(item) + 1).padStart(2, '0')}
                  </span>
                </span>
                <strong className="map-entry-title">{item.title}</strong>
                <ArtifactPreview item={item} />
                <span className="map-entry-foot">
                  <span
                    className="map-state"
                    data-done={done(item) || undefined}
                  >
                    {done(item) && <Icon name="check" size={14} />}
                    {item.skipped
                      ? 'Skipped'
                      : done(item)
                        ? 'Reviewed'
                        : 'To review'}
                  </span>
                  <Icon name="arrow" size={15} />
                </span>
              </button>
            ))}
          </section>
        ))}
        {!items.length && (
          <p className="map-empty">Every item has been reviewed.</p>
        )}
      </div>
      <aside className="overview-sidebar">
        {review.state === 'open' && outstanding.length > 0 && (
          <button
            type="button"
            className="map-next-item"
            onClick={() => onItem(outstanding[0].id)}
          >
            <span>
              Next to review <Icon name="arrow" size={16} />
            </span>
            <strong>{outstanding[0].title}</strong>
          </button>
        )}
        <section className="overview-activity">
          <header>
            <Icon name="chat" />
            <h2>Recent discussion</h2>
          </header>
          {threads.length ? (
            threads.slice(0, 5).map((thread) => {
              const first = thread[0],
                last = thread.at(-1),
                item = review.items.find((i) => i.id === first.item_id)
              if (!item) return null
              return (
                <button
                  key={first.id}
                  onClick={() =>
                    onThread({
                      item: item.id,
                      thread: first.id,
                      anchor: first.anchor,
                    })
                  }
                >
                  <small>
                    {item.title} · {threadLocation(item, first.anchor)}
                  </small>
                  <strong>{last.body}</strong>
                  <span>
                    {last.author === 'agent' ? 'Coding agent' : 'Reviewer'}
                  </span>
                </button>
              )
            })
          ) : (
            <p>Comments on review items will appear here.</p>
          )}
        </section>
      </aside>
    </section>
  )
}
