import React from 'react'
import { gfm } from 'micromark-extension-gfm'
import { gfmFromMarkdown } from 'mdast-util-gfm'
import type { ContentBlock } from '../../core/src/content'
import { diffTokens, type DiffToken } from './diff-syntax'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { PassageMarks } from './quote-passage'

type Node = {
  type: string
  value?: string
  children?: Node[]
  url?: string
  ordered?: boolean
  lang?: string
  start?: number
  align?: ('left' | 'right' | 'center' | null)[]
  depth?: number
}
const blocks = new Set(['root', 'list', 'listItem', 'blockquote'])
function parts(n: Node): Node[] {
  const children = n.children ?? []
  return blocks.has(n.type)
    ? children.flatMap((child, i) =>
        i ? [{ type: 'text', value: '\n' }, child] : [child],
      )
    : children
}
function plain(n: Node): string {
  return n.value ?? (n.type === 'break' ? '\n' : parts(n).map(plain).join(''))
}

function parseProse(source: string, html = false, preservePlain = false) {
  if (!html) {
    const tree = fromMarkdown(source, {
      extensions: [gfm()],
      mdastExtensions: [gfmFromMarkdown()],
    }) as Node
    const definitions = new Map<string, string>()
    function visit(n, f) {
      f(n)
      n.children?.forEach((c) => visit(c, f))
    }
    visit(tree, (n) => {
      if (n.type === 'definition') definitions.set(n.identifier, n.url)
    })
    visit(tree, (n) => {
      if (n.type === 'definition') n.value = ''
      if (n.type === 'linkReference' || n.type === 'imageReference') {
        n.type = n.type === 'linkReference' ? 'link' : 'image'
        n.url = definitions.get(n.identifier)
      }
      if (n.type === 'image') {
        n.type = 'link'
        n.children = [{ type: 'text', value: n.alt || 'Image' }]
      }
      if (n.type === 'footnoteReference') {
        n.type = 'text'
        n.value = '[' + n.label + ']'
      }
      if (n.type === 'footnoteDefinition')
        n.children.unshift({ type: 'text', value: '[' + n.label + '] ' })
      if (n.type === 'listItem' && typeof n.checked === 'boolean')
        n.children.unshift({ type: 'text', value: n.checked ? '☑ ' : '☐ ' })
    })
    if (
      preservePlain &&
      tree.children.every(
        (n) =>
          n.type === 'paragraph' &&
          n.children.every((child) => child.type === 'text'),
      )
    )
      return { type: 'text', value: source } as Node
    return tree
  }
  // Template contents are inert. Copy only text and supported semantic elements into React.
  const template = document.createElement('template')
  template.innerHTML = source
  const types = {
    p: 'paragraph',
    div: 'root',
    section: 'root',
    strong: 'strong',
    b: 'strong',
    i: 'emphasis',
    em: 'emphasis',
    code: 'inlineCode',
    ul: 'list',
    ol: 'list',
    li: 'listItem',
    a: 'link',
    blockquote: 'blockquote',
    br: 'break',
  }
  function convert(el: ChildNode): Node[] {
    if (el.nodeType === 3) return [{ type: 'text', value: el.textContent }]
    if (el.nodeType !== 1) return []
    const element = el as Element,
      tag = element.localName
    if (
      [
        'script',
        'style',
        'iframe',
        'template',
        'svg',
        'math',
        'object',
        'form',
      ].includes(tag)
    )
      return []
    if (tag === 'pre') return [{ type: 'code', value: el.textContent }]
    const children = Array.from(el.childNodes).flatMap(convert)
    if (/^h[1-6]$/.test(tag))
      return [{ type: 'heading', depth: Number(tag[1]), children }]
    const type = types[tag]
    return type
      ? [
          {
            type,
            children,
            ordered: tag === 'ol',
            url: element.getAttribute('href') ?? undefined,
          },
        ]
      : children
  }
  return {
    type: 'root',
    children: Array.from(template.content.childNodes).flatMap(convert),
  } as Node
}
function documentTree(
  source = '',
  html = false,
  content?: ContentBlock[],
  preservePlain = false,
): Node {
  const base = parseProse(source, html, preservePlain)
  if (!content?.length) return base
  const children: Node[] = source ? [base] : []
  for (const block of content) {
    if (block.type === 'markdown') children.push(parseProse(block.text))
    else if (block.type === 'table')
      children.push({
        type: 'table',
        children: [block.columns, ...block.rows].map((row) => ({
          type: 'tableRow',
          children: row.map((value) => ({
            type: 'tableCell',
            children: [{ type: 'text', value }],
          })),
        })),
      })
    else
      children.push({
        type: 'code',
        lang: block.type === 'diff' ? 'diff' : block.language,
        value: block.type === 'diff' ? block.patch : block.code,
      })
  }
  return { type: 'root', children }
}
export const proseText = (
  source?: string,
  html = false,
  content?: ContentBlock[],
) => plain(documentTree(source, html, content, true))

export function RichText({
  source,
  marks,
  html = false,
  content,
}: {
  source?: string
  marks?: any
  html?: boolean
  content?: ContentBlock[]
}) {
  const tree = React.useMemo(
    () => documentTree(source, html, content, !!marks),
    [source, html, content, !!marks],
  )
  const body = plain(tree)
  let offset = 0
  function text(value: string) {
    const start = offset
    offset += value.length
    return marks ? (
      <PassageMarks
        {...marks}
        body={body}
        fromOffset={start}
        toOffset={offset}
      />
    ) : (
      value
    )
  }
  function token(part: DiffToken): React.ReactNode {
    return part.type === 'text' ? (
      text(part.value)
    ) : (
      <span className={part.className}>
        {part.children.map((c, i) => (
          <React.Fragment key={i}>{token(c)}</React.Fragment>
        ))}
      </span>
    )
  }
  function render(n: Node): React.ReactNode {
    if (n.type === 'table') {
      const rows = n.children.map((row, i) => (
        <tr key={i}>
          {row.children.map((cell, j) => {
            const Cell = i === 0 ? 'th' : 'td'
            return (
              <Cell
                key={j}
                scope={i === 0 ? 'col' : undefined}
                style={{ textAlign: n.align?.[j] ?? undefined }}
              >
                {render(cell)}
              </Cell>
            )
          })}
        </tr>
      ))
      return (
        <div
          className="prose-table"
          role="region"
          aria-label="Comparison table"
          tabIndex={0}
        >
          <table>
            <thead>{rows[0]}</thead>
            <tbody>{rows.slice(1)}</tbody>
          </table>
        </div>
      )
    }
    if (n.type === 'code')
      return (
        <pre>
          <code>
            {(n.value ?? '').split('\n').map((line, i) => (
              <React.Fragment key={i}>
                {i > 0 && text('\n')}
                <span
                  className={
                    n.lang === 'diff'
                      ? line.startsWith('+')
                        ? 'rich-added'
                        : line.startsWith('-')
                          ? 'rich-removed'
                          : undefined
                      : undefined
                  }
                >
                  {['javascript', 'typescript', 'json', 'js', 'ts'].includes(
                    n.lang,
                  )
                    ? diffTokens(
                        line,
                        { js: 'javascript', ts: 'typescript' }[n.lang] ??
                          n.lang,
                      ).map((c, i) => (
                        <React.Fragment key={i}>{token(c)}</React.Fragment>
                      ))
                    : text(line)}
                </span>
              </React.Fragment>
            ))}
          </code>
        </pre>
      )
    const content =
      n.value !== undefined
        ? text(n.value)
        : n.type === 'break'
          ? text('\n')
          : parts(n).map((c, i) => (
              <React.Fragment key={i}>{render(c)}</React.Fragment>
            ))
    switch (n.type) {
      case 'delete':
        return <del>{content}</del>
      case 'thematicBreak':
        return <hr />
      case 'paragraph':
        return <p>{content}</p>
      case 'inlineCode':
        return <code>{content}</code>
      case 'emphasis':
        return <em>{content}</em>
      case 'strong':
        return <strong>{content}</strong>
      case 'heading': {
        const Heading = n.depth === 1 ? 'h4' : n.depth === 2 ? 'h5' : 'h6'
        return <Heading>{content}</Heading>
      }
      case 'list':
        return n.ordered ? (
          <ol start={n.start}>{content}</ol>
        ) : (
          <ul>{content}</ul>
        )
      case 'listItem':
        return <li>{content}</li>
      case 'blockquote':
        return <blockquote>{content}</blockquote>
      case 'link':
        return /^(?:https?:\/\/|mailto:|#)/i.test(n.url ?? '') ? (
          <a href={n.url}>{content}</a>
        ) : (
          content
        )
      default:
        return content
    }
  }
  // Keep ordinary passages as direct text nodes for native selection.
  if (tree.children?.length === 1 && tree.children[0].type === 'paragraph')
    return (
      <>
        {parts(tree.children[0]).map((n, i) => (
          <React.Fragment key={i}>{render(n)}</React.Fragment>
        ))}
      </>
    )
  return <>{render(tree)}</>
}
