import React, { useEffect, useRef, useState } from 'react'
import { Menu } from '@base-ui/react/menu'
import { Button } from './components/ui/button'
import { Icon } from './components/icon'
import './proposal-reader.css'
import { AnnotationMode } from './annotation-tool'
import { HeadingAction, NarratedHeading } from './read-aloud'

import { quoteOffset } from '../../core/src/quote'
import { RichText, proseText } from './rich-text'
import { readPassage } from './quote-passage'
export function Proposal({ item, selection, anchor, threads, open }) {
  const annotating = React.useContext(AnnotationMode)
  const root = useRef<HTMLDivElement>(null)
  const jumpTarget = useRef<HTMLElement | null>(null)
  const [picked, setPicked] = useState(null)
  const quoting = selection.type === 'text'
  useEffect(() => {
    if (selection.type === 'node' && selection.path.startsWith('section:')) {
      const section = [
        ...root.current.querySelectorAll<HTMLElement>('[data-section]'),
      ].find((el) => el.dataset.section === selection.path.slice(8))
      section?.scrollIntoView({ block: 'center' })
      return
    }
    if (!quoting) return
    const target = root.current?.querySelector('mark[data-current="true"]')
    target?.scrollIntoView({ block: 'nearest' })
  }, [selection])
  useEffect(() => {
    if (!open) return
    function capture() {
      setPicked(readPassage(root.current))
    }
    document.addEventListener('selectionchange', capture)
    return () => document.removeEventListener('selectionchange', capture)
  }, [open])
  function compose(quote) {
    anchor(quote)
    setPicked(null)
    window.getSelection()?.removeAllRanges()
    requestAnimationFrame(() =>
      document.getElementById('comment-' + item.id)?.focus(),
    )
  }
  useEffect(() => {
    if (!picked || !open) return
    function shortcut(event: KeyboardEvent) {
      if (event.altKey && event.shiftKey && event.code === 'KeyM') {
        event.preventDefault()
        compose(picked.quote)
      }
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  }, [picked, open])
  const roots = threads.filter((c) => !c.parent_id && c.anchor.type === 'text')
  function visitThread(c) {
    anchor(c.anchor)
    if (c.id)
      requestAnimationFrame(() =>
        document.getElementById('thread-' + c.id)?.focus(),
      )
  }
  return (
    <div className="proposal" ref={root}>
      {item.sections.length > 1 && (
        <header className="proposal-reader-bar">
          <div>
            <Icon name="book" size={17} />
            <span>
              {item.sections.length}{' '}
              {item.sections.length === 1 ? 'section' : 'sections'}
            </span>
          </div>
          <Menu.Root
            onOpenChange={(open) => {
              if (open) jumpTarget.current = null
            }}
          >
            <Menu.Trigger
              render={<Button size="sm" variant="outline" />}
              aria-label="Jump to proposal section"
            >
              Jump to section <Icon name="chevron-down" size={14} />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner
                className="review-menu-position"
                align="end"
                sideOffset={4}
              >
                <Menu.Popup
                  className="review-menu proposal-section-menu"
                  finalFocus={() => jumpTarget.current ?? true}
                >
                  {item.sections.map((s) => (
                    <Menu.Item
                      key={s.id}
                      onClick={() => {
                        jumpTarget.current = document.getElementById(
                          'proposal-heading-' + item.id + '-' + s.id,
                        )
                        jumpTarget.current?.scrollIntoView({ block: 'start' })
                      }}
                    >
                      {s.label}
                    </Menu.Item>
                  ))}
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </header>
      )}
      {open && (
        <p className="input-hint">
          {annotating
            ? 'Click a section or select a passage to start a comment.'
            : 'Select a passage to leave a comment.'}
        </p>
      )}
      {quoting &&
        !item.sections.some(
          (s) =>
            s.id === selection.section_id &&
            quoteOffset(
              proseText(s.body, item.display_only, s.content),
              selection,
            ) >= 0,
        ) && (
          <p role="status">
            This passage changed in the current revision. The thread retains the
            original quote.
          </p>
        )}
      {item.sections.map((s, index) => {
        const notes = threads.filter(
          (c) =>
            !c.parent_id &&
            (c.anchor.path === 'section:' + s.id ||
              c.anchor.section_id === s.id),
        )
        return (
          <section
            className="proposal-sheet"
            key={s.id}
            data-guide-path={'section:' + s.id}
          >
            <NarratedHeading
              text={
                s.label +
                '\n\n' +
                proseText(s.body, item.display_only, s.content)
              }
              label={s.label}
              trailingAction={
                open && (
                  <HeadingAction
                    icon="chat"
                    annotation
                    label={'Comment on section ' + s.label}
                    onClick={() =>
                      compose({ type: 'node', path: 'section:' + s.id })
                    }
                  />
                )
              }
            >
              <h3 id={'proposal-heading-' + item.id + '-' + s.id} tabIndex={-1}>
                {item.sections.length > 1 && (
                  <span className="section-index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                )}
                {s.label}
              </h3>
            </NarratedHeading>
            <div
              className="prose-body rich-text"
              data-section={s.id}
              tabIndex={0}
              onClick={(event) => {
                if (!annotating) return
                const quote = readPassage(root.current)?.quote
                if (quote) compose(quote)
                else if (
                  window.getSelection()?.isCollapsed &&
                  !(event.target as Element).closest('mark')
                )
                  compose({ type: 'node', path: 'section:' + s.id })
              }}
            >
              <RichText
                source={s.body}
                content={s.content}
                html={item.display_only}
                marks={{ section: s.id, selection, roots, visitThread }}
              />
            </div>
            {notes.length > 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="section-discussion-link"
                onClick={() => visitThread(notes[0])}
              >
                <Icon name="chat" size={14} /> {notes.length}{' '}
                {notes.length === 1 ? 'thread' : 'threads'} on this section
              </Button>
            )}
          </section>
        )
      })}
      {picked && (
        <button
          className="quote-action"
          title="Comment on passage (Alt+Shift+M)"
          aria-keyshortcuts="Alt+Shift+M"
          style={{ top: picked.top, left: picked.left }}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => compose(picked.quote)}
        >
          Comment on passage
        </button>
      )}
    </div>
  )
}
