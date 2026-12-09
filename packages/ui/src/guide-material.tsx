import React from 'react'
import { historyTree } from '../../core/src/git-plan'
import { Icon, itemIcon } from './components/icon'
import { Button } from './components/ui/button'

function BranchOutline({ item, operations }) {
  const tree = historyTree(item.snapshot, operations)
  function children(parent: string | null) {
    const refs = [...tree.parents].filter(([, base]) => base === parent)
    if (!refs.length) return null
    return (
      <ul>
        {refs.map(([ref]) => (
          <li key={ref}>
            <div>
              <Icon name="network" size={14} />
              <span>{ref.slice(11)}</span>
              <small title="Branch-exclusive commits">
                {tree.lanes.get(ref).length}{' '}
                {tree.lanes.get(ref).length === 1 ? 'commit' : 'commits'}
              </small>
            </div>
            {children(ref)}
          </li>
        ))}
      </ul>
    )
  }
  return (
    <div className="material-tree">
      <code>{item.snapshot.base.slice(0, 8)}</code>
      {children(null)}
    </div>
  )
}
export function GuideMaterial({ item, draft, inspect }) {
  const kind = item.kind.replaceAll('_', ' ')
  const rows =
    item.sections ?? item.options ?? item.steps ?? item.nodes ?? item.entries
  const labels = Array.isArray(rows)
    ? rows.map((row) => row.label).filter(Boolean)
    : []
  return (
    <aside className="guide-material" aria-label="Related review item">
      <div className="material-heading">
        <Icon name={itemIcon(item.kind)} />
        <span>{kind}</span>
      </div>
      <h3>{item.title}</h3>
      {item.kind === 'git_history' ? (
        <BranchOutline
          item={item}
          operations={
            (draft?.revision === item.revision
              ? draft.value?.operations
              : null) ??
            item.value?.operations ??
            []
          }
        />
      ) : labels.length > 0 ? (
        <ul className="material-index">
          {labels.slice(0, 5).map((label, i) => (
            <li key={i}>{label}</li>
          ))}
          {labels.length > 5 && <li>{labels.length - 5} more</li>}
        </ul>
      ) : null}
      <Button size="sm" variant="outline" onClick={() => inspect(item.id)}>
        Open {kind} <Icon name="arrow" />
      </Button>
    </aside>
  )
}
