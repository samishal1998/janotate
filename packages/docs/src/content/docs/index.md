---
title: Quick start
---
From the project directory run `npx janotate` after installing the package locally. The command prints the workspace URL. Use `--no-open` to suppress the browser launch.

The workspace lists open reviews. Filter by title or mode, resume your latest review, or use **Find a review** from any workspace screen. Press Ctrl+K (⌘K on Mac), type a title, then press Enter to open the first match. **Connect your agent** shows the endpoint for this project.

<img alt="Janotate workspace with three open reviews, a Resume latest review button and the project’s MCP endpoint" src="./screenshots/workspace-home.png" />

Open **View review map** to preview a review’s branches, proposal sections, code, and choices. Select a card to work on that item, or choose **Remaining** to see which items still need a response. **Guide** pairs an editor with the agent conversation. **Threads** searches messages and returns you to the passage being discussed.

<img alt="Review map with a branch ancestry preview and the staged rollout proposal" src="./screenshots/review-overview.png" />

Configure your MCP client's stdio command as `npx janotate mcp` in the same directory, or connect to the printed URL with the path `/mcp`. Ask your agent to [open a review](./reference/review_open/). Follow its review link, choose an answer, and submit. Unanswered items are skipped.

Give your coding agent the [plain-text setup instructions](./llms.txt) to connect it to your workspace.

The [agent setup guide](./agents/workflow/) includes the installable project skill, offline CLI reference and pull request example.

The agent can [wait for submission](./reference/review_wait/) or [fetch the result](./reference/review_get/) after a restart. The SQLite file in the project data directory contains your review content. Treat it as sensitive.
