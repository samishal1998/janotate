import React, { useRef, useState } from 'react'
import { Select, SelectOption } from './components/ui/select'
import { Button } from './components/ui/button'
import { ToggleGroup, ToggleGroupItem } from './components/ui/toggle-group'
import { Icon, itemIcon } from './components/icon'
import { AnnotationTool } from './annotation-tool'

export function ReviewStudio({
  active,
  shown,
  items,
  index,
  choose,
  expand,
  open,
  annotating,
  setAnnotating,
  children,
  conversation,
}) {
  const [studioPane, setStudioPane] = useState('discussion')
  const [size, setSize] = useState(29)
  const columns = useRef<HTMLDivElement>(null)
  function resize(value: number) {
    setSize(Math.max(24, Math.min(42, Math.round(value))))
  }
  return (
    <div
      className={active ? 'review-studio' : undefined}
      role={active ? 'region' : undefined}
      aria-label={active ? 'Agent guide' : undefined}
      data-pane={studioPane}
    >
      {active && shown && (
        <header className="studio-deskbar">
          <div className="studio-topic">
            <span className="studio-mark">
              <Icon name="board" size={20} />
            </span>
            <div>
              <small>
                Review studio <span> / </span> Topic {index + 1} of{' '}
                {items.length}
              </small>
              <Select
                aria-label="Discussion topic"
                value={shown.id}
                onValueChange={choose}
              >
                {items.map((entry) => (
                  <SelectOption key={entry.id} value={entry.id}>
                    {entry.title}
                  </SelectOption>
                ))}
              </Select>
            </div>
          </div>
          <div className="studio-pane-switch">
            <ToggleGroup
              aria-label="Studio pane"
              size="sm"
              value={[studioPane]}
              onValueChange={([pane]) => pane && setStudioPane(pane)}
            >
              <ToggleGroupItem value="artifact">
                <Icon name="layers" />
                Artifact
              </ToggleGroupItem>
              <ToggleGroupItem value="discussion">
                <Icon name="chat" />
                Discussion
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <Button
            className="studio-expand"
            size="icon-sm"
            variant="ghost"
            title="Open full-width editor"
            aria-label={'Open ' + shown.kind.replaceAll('_', ' ')}
            onClick={() => {
              expand()
            }}
          >
            <Icon name="fit" />
          </Button>
        </header>
      )}
      <div
        ref={columns}
        className={active ? 'studio-columns' : undefined}
        style={
          active
            ? ({ '--conversation-width': size + '%' } as React.CSSProperties)
            : undefined
        }
      >
        <div className={active ? 'studio-artifact' : undefined}>
          {active && open && (
            <div className="studio-artifact-bar">
              <span>
                <Icon name={itemIcon(shown?.kind)} />
                Artifact
              </span>
              <AnnotationTool active={annotating} onChange={setAnnotating} />
            </div>
          )}
          {children}
        </div>
        {active && (
          <div
            role="separator"
            aria-label="Discussion width"
            aria-orientation="vertical"
            aria-valuemin={24}
            aria-valuemax={42}
            aria-valuenow={size}
            aria-valuetext={size + ' percent'}
            tabIndex={0}
            className="studio-divider"
            onKeyDown={(e) => {
              const value = {
                ArrowLeft: size + 2,
                ArrowRight: size - 2,
                Home: 24,
                End: 42,
              }[e.key]
              if (value !== undefined) {
                e.preventDefault()
                resize(value)
              }
            }}
            onPointerDown={(e) => {
              if (e.button === 0) e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
              const rect = columns.current.getBoundingClientRect()
              resize((100 * (rect.right - e.clientX)) / rect.width)
            }}
            onDoubleClick={() => setSize(29)}
          />
        )}
        {conversation}
      </div>
    </div>
  )
}
