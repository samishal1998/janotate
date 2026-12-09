import React, { useState } from 'react'
import { Button } from './components/ui/button'
import { Textarea } from './components/ui/textarea'
import { RichText } from './rich-text'
import './review-workspace.css'
import { Icon } from './components/icon'

export function GuidedConversation({ review, item, post, busy }) {
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const text = drafts[item.id] ?? ''
  const messages = review.comments.filter((c) => c.item_id === item.id)
  async function send(e) {
    e.preventDefault()
    if (!text.trim() || busy) return
    if (
      await post(item.id, 'comments', {
        anchor: { type: 'item' },
        body: text.trim(),
      })
    )
      setDrafts((previous) =>
        previous[item.id] === text ? { ...previous, [item.id]: '' } : previous,
      )
  }
  return (
    <aside className="guided-conversation" aria-label="Topic conversation">
      <header className="studio-conversation-bar">
        <span>
          <Icon name="chat" /> Discussion
        </span>
        <span aria-label={messages.length + ' messages'}>
          {messages.length}
        </span>
      </header>
      <div className="guide-dialogue">
        <div className="guide-opening">
          <span className="guide-avatar">
            <Icon name="cpu" />
          </span>
          <div className="rich-text">
            <strong className="guide-speaker">Coding agent</strong>
            <RichText
              source={
                item.guide ??
                item.context ??
                item.prompt ??
                'Explore this item or start a discussion with your agent.'
              }
            />
          </div>
        </div>
        <div role="log" aria-label="Topic discussion">
          {messages.map((c) => (
            <article
              className="guide-message"
              key={c.id}
              data-author={c.author}
            >
              <strong>
                {c.author === 'agent' ? 'Coding agent' : 'Reviewer'}
              </strong>
              {c.parent_id && (
                <small>
                  Reply to{' '}
                  {messages
                    .find((m) => m.id === c.parent_id)
                    ?.body.slice(0, 80) ?? 'earlier comment'}
                </small>
              )}
              <div className="rich-text">
                <RichText source={c.body} />
              </div>
            </article>
          ))}
        </div>
        {review.state === 'open' && (
          <form
            onSubmit={send}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                (event.metaKey || event.ctrlKey) &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault()
                event.currentTarget.requestSubmit()
              }
            }}
          >
            <Textarea
              aria-label="Message to the agent"
              maxLength={10000}
              placeholder="Ask a question or suggest a change…"
              value={text}
              onChange={(e) =>
                setDrafts({ ...drafts, [item.id]: e.target.value })
              }
            />
            <Button disabled={busy || !text.trim()} size="sm" type="submit">
              <Icon name="arrow" size={14} /> Send message
            </Button>
          </form>
        )}
      </div>
    </aside>
  )
}
