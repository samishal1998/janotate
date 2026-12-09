---
title: Content blocks
---
Choose the item kind for the response you need. Use a decision for a choice, a proposal for passage comments, and a plan for stage approvals. Give the reviewer the evidence for that response in an ordered `content` array. Blocks are read-only and share their containing item's answer.

Place `content` on any item, an individual decision option, or a proposal section. An option needs `tradeoffs` or `content`. A section needs `body` or `content`. When both are present the existing text comes first. Section text and block content can be selected together for a passage comment.

| Block type | Fields | Use it for |
| --- | --- | --- |
| `markdown` | `text` | Headings, paragraphs, lists, task lists, links, quotes, strikethrough, pipe tables and fenced code |
| `table` | `columns`, `rows` | Comparisons from structured data. Each row has one plain string per column |
| `code` | `code`, optional `language` | A literal snippet, including backticks. Use `typescript`, `javascript` or `json` for syntax color |
| `diff` | `patch` | Additions and deletions that explain one option. For hunk rulings choose a diff item |

For schema edits use a DBML item. For graph variants and playback use a diagram item. For a custom form use the sandboxed HTML item. Review Markdown renders data locally. JSX, imports and JavaScript expressions are not executed. Image references appear as links.

### Working review payload

```json
{
  "title": "Choose the retry contract",
  "items": [{
    "kind": "decision", "key": "retry", "title": "What should a retry return?",
    "prompt": "A payment was recorded but the client timed out. Choose what happens on the next request.",
    "content": [
      {"type": "markdown", "text": "### Delivery guarantees\n\n- Preserve the original receipt.\n- Avoid charging the customer twice."},
      {"type": "table", "columns": ["Strategy", "Second charge", "Lookup"], "rows": [["Replay receipt", "Never", "Required"], ["Send again", "Possible", "None"]]}
    ],
    "options": [
      {"id":"replay","label":"Replay the receipt","recommended":true,"tradeoffs":"Requires a receipt lookup.","content":[{"type":"diff","patch":"- return charge(request)\n+ return receipts.get(request.id)"}]},
      {"id":"send","label":"Send again","content":[{"type":"markdown","text":"Simpler to implement. **Duplicate charges are possible.**"},{"type":"code","language":"typescript","code":"return charge(request)"}]}
    ]
  }]
}
```

[Download a complete mixed-content decision](../../examples/mixed-decision.json). Run `janotate review preview mixed-decision.json --browser` to see it, then `janotate review open mixed-decision.json --json` to share the working review.
