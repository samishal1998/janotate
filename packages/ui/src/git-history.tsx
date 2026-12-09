import React, { useState } from 'react'
import { branchCanvas, gitTreeRows } from './git-tree-layout'
import { historyTree, type GitOperation } from '../../core/src/git-plan'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { Icon } from './components/icon'
import './git-history.css'

const labels = {
  move: 'Move',
  copy: 'Copy',
  cherry_pick: 'Cherry-pick',
  add: 'Add',
}
const short = (id: string) => (id.startsWith('plan:') ? id : id.slice(0, 8))
const branchName = (ref: string) => ref.replace(/^refs\/heads\//, '')
type Source = { ref: string; id: string }
export function GitHistory({ item, answer, change, open: editable }) {
  const [action, setAction] = useState<keyof typeof labels>('move')
  const [source, setSource] = useState<Source | null>(null)
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [over, setOver] = useState('')
  const operations: GitOperation[] = answer.operations
  const [original, setOriginal] = useState(false)
  const [dragging, setDragging] = useState<Source | null>(null)
  const open = editable && !original
  const tree = historyTree(item.snapshot, original ? [] : operations)
  const [mode, setMode] = useState<'Branches' | 'Commits'>(() =>
    new URLSearchParams(location.search).get('gitView') === 'branches'
      ? 'Branches'
      : 'Commits',
  )
  const [branch, setBranch] = useState<string | null>(null)
  const branchDrag = React.useRef<string | null>(null)
  const rows = gitTreeRows(tree, item.snapshot.base, mode === 'Branches')
  const canvas = mode === 'Branches' ? branchCanvas(rows) : null
  const positions =
    canvas?.points ??
    new Map(rows.map((r, i) => [r.id, { x: 12 + r.lane * 13, y: i * 48 + 24 }]))
  const width = 26 + Math.max(...rows.map((r) => r.lane)) * 13
  const colors = [
    'var(--plot-base)',
    'var(--plot-blue)',
    'var(--plot-mint)',
    'var(--plot-apricot)',
  ]
  const color = (lane) => (lane ? colors[1 + ((lane - 1) % 3)] : colors[0])
  function moveBranch(from: string, onto: string | null) {
    if (!open || !from) return
    const next: GitOperation[] = [
      ...operations,
      { action: 'move_branch', branch: from, onto },
    ]
    try {
      if (next.length > 200)
        throw Error('This plan has reached 200 operations.')
      historyTree(item.snapshot, next)
      change({ ...answer, operations: next })
      setDragging(null)
      setMessage(
        'Moved ' +
          branchName(from) +
          ' onto ' +
          (onto ? branchName(onto) : 'shared base') +
          '.',
      )
      setBranch(null)
      setSource(null)
    } catch (e) {
      setMessage(e.message)
    }
  }
  // Scrolling can move another row under the pointer before native dragstart.
  const pressed = React.useRef<Source | null>(null)
  function startDrag(e, fallback: Source) {
    const picked = pressed.current ?? fallback
    if (picked.id === picked.ref) branchDrag.current = picked.ref
    else drag.current = picked
    setDragging(picked)
    e.dataTransfer.setData('text/plain', picked.id)
    e.dataTransfer.effectAllowed =
      picked.id === picked.ref || action === 'move' ? 'move' : 'copy'
  }
  function finishDrag() {
    setDragging(null)
    pressed.current = null
    branchDrag.current = null
    drag.current = null
    setOver('')
  }
  function branchTarget(onto: string | null) {
    return {
      onDragOver(e) {
        if (open && (branchDrag.current || (drag.current && onto))) {
          e.preventDefault()
          e.stopPropagation()
          setOver(onto ?? 'base')
        }
      },
      onDrop(e) {
        if (!branchDrag.current && drag.current && onto) {
          e.preventDefault()
          e.stopPropagation()
          apply(onto, null, drag.current)
          finishDrag()
          return
        }
        if (!branchDrag.current) return
        e.preventDefault()
        e.stopPropagation()
        moveBranch(branchDrag.current, onto)
        branchDrag.current = null
        setOver('')
      },
    }
  }
  function refButton(ref: string) {
    return (
      <Button
        key={ref}
        size="xs"
        variant={branch === ref ? 'secondary' : 'outline'}
        className="git-ref"
        aria-label={'Branch ' + branchName(ref)}
        aria-description="Restack the whole branch, including its dependent branches."
        title={open ? 'Restack branch ' + ref + ' with its descendants' : ref}
        aria-pressed={branch === ref}
        draggable={open}
        {...branchTarget(ref)}
        data-over={over === ref || undefined}
        onPointerDown={() => {
          pressed.current = { ref, id: ref }
        }}
        onDragStart={(e) => startDrag(e, { ref, id: ref })}
        onDragEnd={finishDrag}
        onClick={() => {
          setBranch(branch === ref ? null : ref)
          setSource(null)
          setMessage('')
        }}
      >
        <Icon name="network" size={13} />
        <span className="git-ref-prefix">Branch</span>
        {branchName(ref)}
      </Button>
    )
  }
  const drag = React.useRef<Source | null>(null)
  function apply(to: string, before: string | null, selected = source) {
    if (!open) return
    let op: GitOperation
    if (action === 'add') {
      if (!subject.trim())
        return setMessage('Enter a subject for the new commit.')
      op = { action, to, before, subject: subject.trim() }
    } else {
      if (!selected) return setMessage('Select a source commit first.')
      if (action === 'cherry_pick' && selected.id.startsWith('plan:'))
        return setMessage('Cherry-pick requires an existing commit.')
      op = { action, from: selected.ref, source: selected.id, to, before }
    }
    const next = [...operations, op]
    try {
      if (next.length > 200)
        throw Error('This plan has reached 200 operations.')
      historyTree(item.snapshot, next)
      change({ ...answer, operations: next })
      setDragging(null)
      setMessage(labels[action] + ' queued on ' + branchName(to) + '.')
      setSource(null)
      setSubject('')
    } catch (e) {
      setMessage(e.message)
    }
  }
  function drop(to, before) {
    const key = to + '/' + before
    return {
      'data-over': over === key || undefined,
      onDragOver(e) {
        if (!open || !drag.current || action === 'add') return
        e.preventDefault()
        setOver(key)
      },
      onDrop(e) {
        e.preventDefault()
        if (drag.current && open) apply(to, before, drag.current)
        drag.current = null
        setOver('')
      },
    }
  }
  const placing = open && (action === 'add' || !!source)
  const picked = dragging ?? (branch ? { ref: branch, id: branch } : source)
  const wholeStack = picked && picked.id === picked.ref
  const intent = picked
    ? wholeStack
      ? 'Restack ' +
        branchName(picked.ref) +
        ' with its descendants. Choose a parent branch or the shared base.'
      : labels[action] +
        ' commit ' +
        short(picked.id) +
        '. Choose a position or a branch tip.'
    : ''
  return (
    <div
      className="git-history"
      data-drag-kind={dragging ? (wholeStack ? 'branch' : 'commit') : undefined}
    >
      <div className="git-workbar">
        <div className="git-modes" role="group" aria-label="Graph view">
          {(['Branches', 'Commits'] as const).map((m) => (
            <Button
              key={m}
              size="sm"
              variant={mode === m ? 'secondary' : 'ghost'}
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m)
                setSource(null)
              }}
            >
              {m}
            </Button>
          ))}
        </div>
        {operations.length > 0 && (
          <div className="git-modes" role="group" aria-label="Compare history">
            {['Original', 'Planned'].map((label) => (
              <Button
                size="sm"
                key={label}
                aria-pressed={original === (label === 'Original')}
                variant={
                  original === (label === 'Original') ? 'secondary' : 'ghost'
                }
                onClick={() => {
                  setOriginal(label === 'Original')
                  setBranch(null)
                  setSource(null)
                  setMessage('')
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
        {open && mode === 'Commits' && (
          <div className="git-modes" role="group" aria-label="Git operation">
            {Object.entries(labels).map(([key, label]) => (
              <Button
                key={key}
                size="sm"
                variant={action === key ? 'secondary' : 'ghost'}
                aria-pressed={action === key}
                onClick={() => {
                  setBranch(null)
                  setAction(key as typeof action)
                  setMessage('')
                  setSource(null)
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
      </div>
      {open &&
        mode === 'Commits' &&
        (action === 'add' ? (
          <Input
            aria-label="New commit subject"
            maxLength={240}
            placeholder="New commit subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        ) : (
          <p>
            Drag the commit title to edit one commit. Drag a branch label to
            restack its entire branch.
          </p>
        ))}
      {open && intent && (
        <div
          className="git-intent"
          role="status"
          data-scope={wholeStack ? 'branch' : 'commit'}
        >
          {intent}
        </div>
      )}
      <div
        className="git-scroll"
        role="region"
        aria-label="Git ancestry graph"
        tabIndex={0}
      >
        <div
          className="git-tree"
          data-canvas={canvas ? 'branches' : 'commits'}
          style={
            canvas
              ? { minWidth: canvas.width, height: canvas.height }
              : {
                  paddingLeft: width,
                  minWidth: `max(100%, ${width + 250}px)`,
                }
          }
        >
          <svg
            width={canvas ? '100%' : width}
            viewBox={
              canvas ? `0 0 ${canvas.width} ${canvas.height}` : undefined
            }
            preserveAspectRatio={canvas ? 'none' : undefined}
            height={canvas?.height ?? rows.length * 48}
            aria-hidden="true"
          >
            {rows
              .filter((r) => r.parent)
              .map((r) => {
                const a = positions.get(r.id),
                  b = positions.get(r.parent)
                return (
                  <path
                    key={r.id}
                    d={
                      canvas
                        ? `M${b.x} ${b.y} H${a.x - 30} Q${a.x - 16} ${b.y} ${a.x - 16} ${b.y + (a.y - b.y) / 2} T${a.x} ${a.y}`
                        : `M${a.x} ${a.y} V${b.y - 18} Q${a.x} ${b.y - 9} ${(a.x + b.x) / 2} ${b.y - 7} T${b.x} ${b.y}`
                    }
                    fill="none"
                    stroke={color(r.lane)}
                    strokeWidth="2"
                  />
                )
              })}
            {rows.map((r) => {
              const p = positions.get(r.id)
              return (
                <circle
                  key={r.id}
                  cx={p.x}
                  cy={p.y}
                  r={mode === 'Branches' || r.refs.length ? 5 : 3.5}
                  fill={
                    mode === 'Commits' && r.refs.length
                      ? color(r.lane)
                      : 'var(--plot-bg)'
                  }
                  stroke={color(r.lane)}
                  strokeWidth="2.5"
                />
              )
            })}
          </svg>
          {rows.map((r) => (
            <div
              key={r.id}
              className="git-tree-row"
              style={
                {
                  '--lane': color(r.lane),
                  ...(canvas && {
                    left: `calc(${(positions.get(r.id).x / canvas.width) * 100}% + 8px)`,
                    top: positions.get(r.id).y - 19,
                  }),
                } as React.CSSProperties
              }
              data-node={r.id}
              data-head={(mode === 'Commits' && r.refs.length > 0) || undefined}
              {...(r.ref && mode === 'Commits' ? drop(r.ref, r.id) : {})}
            >
              {!r.ref && (
                <Button
                  variant="ghost"
                  size="xs"
                  {...branchTarget(null)}
                  data-over={over === 'base' || undefined}
                  onClick={() => moveBranch(branch, null)}
                  title={r.id}
                >
                  Shared base <code>{short(r.id)}</code>
                  {mode === 'Commits' && r.refs.length > 0 && (
                    <span className="git-head-badge">Branch head</span>
                  )}
                </Button>
              )}
              {mode === 'Commits' && r.ref && (
                <button
                  type="button"
                  className="git-commit"
                  aria-description={
                    (r.refs.length ? 'Branch head. ' : '') +
                    'This handle acts on one commit.'
                  }
                  title={labels[action] + ' one commit · ' + r.id}
                  aria-pressed={source?.id === r.id}
                  draggable={open && action !== 'add'}
                  onPointerDown={() => {
                    pressed.current = { ref: r.ref, id: r.id }
                  }}
                  onDragStart={(e) => startDrag(e, { ref: r.ref, id: r.id })}
                  onDragEnd={finishDrag}
                  onClick={() => {
                    setBranch(null)
                    if (open) setSource({ ref: r.ref, id: r.id })
                  }}
                >
                  <span className="git-subject">{r.subject}</span>
                  <span className="git-commit-meta">
                    <code>{short(r.id)}</code>
                    {r.refs.length > 0 && (
                      <span className="git-head-badge">Branch head</span>
                    )}
                  </span>
                </button>
              )}
              {r.refs.map((ref) => (
                <React.Fragment key={ref}>
                  {refButton(ref)}
                  {open && branch && branch !== ref && (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => moveBranch(branch, ref)}
                      aria-label={'Stack onto ' + branchName(ref)}
                    >
                      Stack here
                    </Button>
                  )}
                  {mode === 'Commits' && open && !branch && (
                    <button
                      className="git-tip"
                      {...drop(ref, null)}
                      onClick={() => apply(ref, null)}
                      aria-label={'Place at tip of ' + branchName(ref)}
                    >
                      ＋ Tip
                    </button>
                  )}
                </React.Fragment>
              ))}
              {mode === 'Branches' && r.ref && (
                <small>
                  {tree.lanes.get(r.ref).length}{' '}
                  {tree.lanes.get(r.ref).length === 1 ? 'commit' : 'commits'}
                </small>
              )}
              {mode === 'Commits' && r.ref && placing && !branch && (
                <Button
                  size="xs"
                  variant="outline"
                  aria-label={'Place before ' + r.subject}
                  onClick={() => apply(r.ref, r.id)}
                >
                  Before
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>
      {open && mode === 'Branches' && !branch && (
        <p>
          Select a branch to inspect its commits. Drag its label onto another
          branch to restack it.
        </p>
      )}
      {branch && (
        <div className="git-inspector">
          <strong>{branchName(branch)}</strong>
          <p>
            Based on{' '}
            {tree.parents.get(branch)
              ? branchName(tree.parents.get(branch))
              : 'shared base'}
          </p>
          <ol>
            {tree.lanes.get(branch).map((c) => (
              <li key={c.id}>
                <code>{short(c.id)}</code> {c.subject}
              </li>
            ))}
          </ol>
          {!tree.lanes.get(branch).length && <p>No exclusive commits.</p>}
          {open && tree.parents.get(branch) && (
            <Button
              size="xs"
              variant="outline"
              onClick={() => moveBranch(branch, null)}
            >
              Move to shared base
            </Button>
          )}
        </div>
      )}
      <div role="status">{message}</div>
      <div className="git-queue">
        <strong>Planned operations · {operations.length}</strong>
        {open && operations.length > 0 && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              change({ ...answer, operations: operations.slice(0, -1) })
              setSource(null)
              setMessage('Last operation removed.')
            }}
          >
            Undo last
          </Button>
        )}
      </div>
      {operations.length > 0 && (
        <ol className="git-log">
          {operations.map((op, i) =>
            op.action === 'move_branch' ? (
              <li key={i}>
                Stack {branchName(op.branch)} onto{' '}
                {op.onto ? branchName(op.onto) : 'shared base'}
              </li>
            ) : (
              <li key={i}>
                {labels[op.action]}{' '}
                {op.action === 'add' ? (
                  op.subject
                ) : (
                  <code title={op.source}>{short(op.source)}</code>
                )}{' '}
                → {branchName(op.to)}{' '}
                {op.before ? 'before ' + short(op.before) : 'at tip'}
              </li>
            ),
          )}
        </ol>
      )}
    </div>
  )
}
