---
title: Connect your coding agent
---
## Connect to this workspace

Open **Connect your agent** on the workspace home page and copy the MCP endpoint. Add it to your client as a Streamable HTTP server. On a hosted workspace, configure the operator-provided MCP bearer token in the client's secret settings.

<img alt="Expanded Connect your agent panel with the workspace MCP endpoint, its Copy button and the agent setup guide" src="../../screenshots/connect-agent.png" />

For stdio, use `npx` as the command and `janotate`, `mcp` as its arguments. Start the client in the project directory. If the server uses a custom data directory, pass the same `--data` and directory as two additional arguments. An absolute data path works from any working directory.

## Give the agent its workflow

Janotate sends brief instructions during MCP initialization. Clients can list and read these resources on demand.

| Resource | Contents |
| --- | --- |
| `janotate://agent/workflow` | Open a review, handle live threads, resume, and interpret results. |
| `janotate://agent/catalog` | Supported tools, item kinds, and their reference URIs. |
| `janotate://agent/content` | Reusable Markdown, tables, code and diffs with a complete mixed-content decision. Also available with `janotate context content`. |
| `janotate://items/diagram` | Author a diagram and walkthrough. Substitute any kind listed in the catalog. |

With the package installed, the same guidance is available offline in the terminal.

```sh
npx janotate context
npx janotate context diagram
npx janotate context --json
```

Run `npx janotate skill install` from the project root to install the shipped skill at `.agents/skills/janotate/SKILL.md`. It preserves existing custom instructions. If your agent uses another skill directory, `npx janotate skill` prints the complete skill for you to save there. These commands work before the server starts.

For clients that only expose tools, put this in the project's agent instructions.

> Search past decisions before opening a Janotate review. Share its URL. Wait with after_comment starting at zero. Reply to each thread before advancing the cursor. On submission, read the answers, skipped items and comments. Resume a previous review by ID.

## Try a pull request review

Run `npx janotate review-pr --example` to open the included receipt-retry review. To import your own, pass the path to a finished feynman-review v2 `review.json`. Use the same `--data` as your existing workspace. Add `--json` when a script needs the URL, review ID and item IDs.

## Author a review from a file

From the project directory, use the same JSON object you would pass to `review_open`, or a JSON array of items with `--title`. Try the [PML proposal, comparison and decision](../../examples/authoring-review.json).

```sh
npx janotate review preview authoring-review.json --json
npx janotate review preview authoring-review.json --browser
npx janotate review open authoring-review.json --json
```

The first command validates the payload and prints an outline and warnings about ignored item fields without starting a server. Browser preview opens a session review that expires in one hour. Open creates a normal review and returns its URL and IDs. To close a duplicate, run `npx janotate review close REVIEW_UUID --json`. Use the full UUID. To discover both endpoints programmatically, run `npx janotate --no-open --json`.

Give related items the same `group` for a numbered outline. Set a unique permanent `key` on the target item and link to it from Markdown with `#ref-KEY`. To target a proposal section use `#ref-KEY/SECTION_ID`. All item kinds accept a Markdown `context` introduction.


## Conversational reviews

Set `guide` on the first item to start in Guide. Give each item a short Markdown introduction with the context and a direction the reviewer can explore. Reviewers can switch topics, send free-form messages, and open the underlying graph, proposal, or decision. Keep waiting with `review_wait`; respond to each question with `discussion_reply` on its item and parent comment. Guide displays the reply in that topic. Formal answers still come from the items.
