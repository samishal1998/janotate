# Delivery status

| Phase | Verification |
| --- | --- |
| 1 Core loop | npm run build built UI, server and seven static pages. npm test passed both tests, including HTTP open, Chromium submission, server restart and identical stdio review_get response. |
| 2 Discussion | npm run build and npm test passed (3 tests), including a browser option comment, MCP item_update reply and a two-item isolation test. |
| 3 Dynamic HTML | node --test --test-timeout=45000 tests/security.test.ts passed in Chromium. Checked parent storage and cookies, policy-blocked network and cross-item post, top navigation, schema rejection, unknown field removal, accepted form and fetch, and replay rejection. |
| 4 Diagrams and diffs | node --test tests/catalog.test.ts passed. The CLI entrypoint review returned node and hunk anchors; a 200-hunk diff started collapsed and the last hunk opened within the test deadline. |
| 5 Workspace and hosting | node --test tests/hosting.test.ts passed. The agent queried a confirmed decision and skipped a duplicate question. Rejected incorrect and cross-role tokens, missing UI login and a mismatched Host header. |

## Decisions

Node 24 only (observed v24.22.1). Keep one decision log per project. Enable Markdown export in workspace mode and disable it in session mode. Use separate static browser and MCP tokens for hosted deployments. Defer domain registration and publishing.

## Dependency evidence and deviations

Offline npm metadata identified the latest cached releases as MCP SDK 1.32.2, Hono 4.13.19, React 19.3.1, Vite 8.3.8, Zod 4.6.7, Vitest 5.1.0, Playwright 1.65.1, Astro 7.4.0 and Starlight 0.42.6. The SDK latest tag points to v1 and the manifest pins 1.32.2. Live registry status was unverifiable under the external-service restriction. Package installation used local cached artifacts, with React and React DOM aligned at 19.2.8, Vite 8.3.6, Hono 4.13.14 and Playwright 1.64.1 (matches installed Chromium 1248). npm workspaces use the available offline cache; pnpm 12.8.1 is installed but its release metadata was unavailable. Node's built-in test runner covers unit, integration and browser tests. Mermaid had no cached npm release metadata.

## Branding

- The current logo is the supplied solid navy SVG at `assets/brand/janotate-solid-vector.svg`. The app theme and Starlight config select this master. The SVG favicon is an exact copy in `packages/docs/public/favicon.svg`. The 32px compatibility icon and 180px Apple touch icon are raster exports of the same master.
- The previous Nov 19 PNG handoff remains archived in `assets/brand/Janotate_StraightLine_Final_Assets/`.
- `assets/brand/tokens.css` maps the handoff’s palette to product theme roles. `packages/docs/src/theme.css` maps those roles to Starlight. The older handoff under `branding/Janotate_Brand_Assets` is historical.

## Final checks

- `npm test` passed all nine test cases, covering the store, both MCP transports, docs examples, Chromium review and sandbox flows, decision reuse, history, quotas and errors.
- `npm run typecheck` passed on Node 24.22.1. The pinned Oxlint 1.93.0 CLI ran from the local package cache with `--deny-warnings packages/core/src packages/server/src packages/ui/src scripts bin tests` and exited successfully.
- `npm run build` produced the browser bundle, server and 23 Starlight pages, including the generated 404 page. A temporary broken internal link made `node scripts/build.mjs` fail. Removing it restored a successful build. The checker also verifies local anchor targets.
- `node tests/wait.long.ts` ran for 600,107 ms with 14 pending responses and 120 progress notifications. Every call completed within the client's 60-second deadline. This run began before the final core service refactor. The final integration suite exercised the refactored wait path.
- `node tests/package.smoke.ts` installed the local tarball using a loopback mirror of cached packages. Warm-cache npx launch to a rendered decision took 1,160 ms. The installed package served its documentation with Astro absent from runtime dependencies.
- `npm run screenshots` rendered the interface examples in Chromium for all eleven native kinds. After a theme change rerun this command and rebuild the site.

## Limits and open items

The diagram renderer supports named nodes, simple arrows and TD/TB/LR layout in Mermaid flowcharts. Full Mermaid syntax remains outside the implementation because the package was unavailable offline. Text anchors use native browser ranges and text-quote selectors.

The six required sandbox checks ran in Chromium. These checks establish the tested browser restrictions. They do not certify complete network isolation for arbitrary JavaScript. Hosted token and Host enforcement ran on loopback. A public TLS reverse proxy and remote CI were not exercised.

The repository is local and the package is unpublished.

## Review workspace redesign

The React workspace uses shadcn/ui Base Nova card and form components with Tailwind CSS v4. Desktop reviews show the item outline, answer choices, per-item discussion and progress. At narrow widths, navigation collapses and discussion moves below its item. The static Starlight site includes refreshed screenshots for all eleven item kinds.

The production build, type check and all nine tests passed. Chromium opened a live two-item session at 320, 1100 and 1440 px without horizontal overflow. The mobile menu navigated to the second item and closed after selection.

## Interactive plan and discussion

The plan viewer shows a branching map with stage descriptions, deliverables and annotation counts. Guided review walks plan stages or discussion threads. Opening a diagram thread selects its variant and node. The discussion panel groups replies, filters by stage, and keeps separate drafts while the reviewer switches threads.

The code item brings the native kind count to twelve. It uses CodeMirror 6 for editable JavaScript, TypeScript, JSON and plain text. Diffs use react-diff-view and Prism for unified and split views. The dependencies came from local caches.

`npm run typecheck` and `npm run build` passed. `npm test` passed all ten tests, including Chromium coverage of guided annotations, threaded replies, variant anchors, split diffs and saved code. In the live Field Notes example, Chromium followed the third discussion thread to the Concurrent edit diagram and verified that variant was selected.

## Live proposal review

The workspace now includes fifteen native item kinds. The three additions are `proposal`, `ranking` and `range`. Proposal comments carry the section ID, exact quote, original offset and surrounding text. A changed or ambiguous passage keeps its original discussion. The scope board also accepts cross-column drops. Reordering and scope changes have keyboard-accessible alternatives.

The light, dark and system appearance control applies to the review and decision log and persists across reloads. The journey starts in the desktop sidebar, can be dragged or moved with arrow keys, and collapses on narrow screens. Pressing Home on its move handle restores its default position.

The browser holds one versioned request per open review for up to 25 seconds. Committed changes wake listeners. An unchanged hold returns HTTP 204. After a disconnect the client backs off and resumes from its last version. `review_wait` can also wake on reviewer comments with a resumable `after_comment` cursor. The new `discussion_reply` MCP tool replies on the original anchor and preserves answers and revisions. An agent must be connected and consuming this feed to answer new comments.

For infrastructure, the existing flowchart renderer now accepts typed resources per variant. The example switches between Kubernetes ingress, service, deployment and pods, and GitHub Actions triggers, jobs and a preview environment. The local npm and Bun caches had no React Flow, Dagre or ELK.js package available. A dedicated graph layout dependency and automatic manifest import remain open for larger diagrams. No external service was contacted.

`npm run typecheck`, `npm run build`, and `npm test` passed (11 tests). The new Chromium test exercised passage selection and persistence, live agent replies, dropped connections with draft preservation, guide controls, light mode persistence, reorder and range answers, cross-column drops, and inspection in both infrastructure views. The pinned Oxlint 1.93.0 CLI passed with `--deny-warnings packages/core/src packages/server/src packages/ui/src scripts bin tests`. `npm run screenshots` rendered all fifteen interface pages' examples.

`node scripts/pilot-demo.ts` opens a fresh eight-item workspace review with one example discussion. Chromium verified this demo at 320, 1100 and 1440 pixels, in light and dark appearances, without horizontal page overflow. Pointer drag, collapse, expansion and keyboard reset worked on the desktop guide.

`npm run test:wait` passed against the event-driven wait implementation. The ten-minute run took 600,112 ms, completed 14 holds within the client deadline and delivered 119 progress notifications.

## Graphs and schema review

Infrastructure diagrams now use React Flow 13.0.2 and Dagre 3.1.3. The diagram item keeps its existing flowchart input and variant, node and edge comment paths. Kubernetes and GitHub Actions examples support node dragging, zoom, fit and fullscreen. I compared an initial Cytoscape.js implementation with React Flow. React Flow's custom React nodes let a table expose real column buttons and connect edges directly to those fields. The final bundle uses React Flow.

The sixteenth native kind is `dbml`. It combines the official `@dbml/parse` 12.1.0 compiler, CodeMirror and the shared graph canvas. The per-file compiler runs in browser memory. The optional baseline produces selectable changes for tables, columns, indexes and relationships. The first version returned the exact edited source. Diagram previews and comparisons cover relational structure. Additional DBML declarations stay available in the editor. Multi-file projects and live Kubernetes manifest or workflow imports remain open.

The review outline is searchable. Focus view shows one item, and the threads view indexes conversations across the review and returns the reviewer to the original anchor. The sample command is `node scripts/pilot-demo.ts --schema`. Library verification and installation used the user's authorization to access official documentation and npm. No review content was sent to these services.

`npm run typecheck`, `npm run build`, `npm test` (13 passing tests) and the pinned Oxlint CLI with `--deny-warnings` passed. The Chromium schema test blocked and recorded off-origin requests and observed none. It exercised compilation errors, edited-source persistence, column discussions, focus navigation and exact MCP results. `npm run screenshots` rendered all sixteen interfaces. Manual Chromium checks covered dragging a graph node, entering and leaving fullscreen, and the live review at 320 and 1440 px.

## Review controls and DBML patches

The review and documentation use lighter slate backgrounds in dark mode. All nine dropdowns use the shadcn/ui Base Nova Native Select, with themed desktop menus in supporting browsers and native touch pickers. The primary actions, discussion composer, schema actions and annotation toggle use the Base Nova Button. **Annotate** gives precise targets a custom pointer and focuses the discussion composer. Reviewers can select a passage or tap an available target. Escape exits annotation mode and keeps the comment draft.

DBML source opens read-only. **Edit DBML** opens the editor and **Preview patch** shows additions and deletions against the proposal. New completed DBML answers carry `format`, `base_revision` and a unified `patch`. A confirmed unchanged schema has an empty patch. The store checks the revision and patch before saving. Existing open reviews convert saved source strings on submission. Completed reviews from the previous version retain their original result shape.

`npm run build`, `npm run typecheck`, `npm run lint -- --deny-warnings` and `npm test` passed on Node 24.22.1 (18 tests). Chromium covered cursor and touch targeting, keyboard theme selection, narrow-header fit, DBML preview, save, reload and exact MCP patch delivery. The diagram, editor and patch preview each fit widths of 320, 360, 768, 1100 and 1440 px with zero horizontal page overflow. `npm run screenshots` regenerated all sixteen interface screenshots. `npm_config_offline=true node tests/package.smoke.ts` installed the tarball from cache, rendered a decision with `npx` and opened the packaged docs.

## Compact workspace and motion review

The desktop review uses a single toolbar for views, layout and annotation. On phones, appearance and navigation share the brand header. The first schema diagram now starts at 344 px on a 1440 px viewport, previously 491 px, with a 370 px canvas in both versions. At 320 px wide it starts at 488 px, previously 587 px. Chromium also checked 768 and 1100 px for page overflow. Focus changes and arriving comments have short transitions that respect the reduced-motion preference.

The guide has **Float** and **Dock** actions in both its open and collapsed states. It supports pointer and touch dragging back to the dock, keyboard movement, and Home to redock. The current stop survives placement changes.

Agents can add a narrated walkthrough to each diagram variant. The local examples follow a Kubernetes request, a GitHub Actions deployment, and a retried write after a lost receipt. The seventeenth native kind, `lottie`, accepts self-contained 2D vector animations. The app lazy-loads the SVG light player from the pinned `lottie-web` 5.13.0 package. Playback starts paused. Frame and inclusive frame-range comments reach the agent as structured node anchors. This renderer supports a bounded subset of Lottie and keeps the existing script policy. The [interface reference](packages/docs/src/content/docs/interfaces/lottie.md) lists supported shapes and limits.

`npm run build`, `npm run typecheck`, `npm run lint -- --deny-warnings`, and `npm test` passed (24 tests). `npm run screenshots` generated all 17 interface screenshots. `npm_config_offline=true node tests/package.smoke.ts` installed the packaged app, rendered a review and opened its docs. `node scripts/pilot-demo.ts --motion` opened a four-item review on port 33419. Chromium verified the live walkthrough, redocking, Lottie range targeting, retry variant and rollout plan on both desktop and phone layouts.

## Server-side narration

Projects can enable Kitten Nano 0.8 INT8 with `janotate voice install`. Each project stores its own selection. The OS user shares the model and native runtime between projects. The server starts one CPU worker when someone chooses **Listen** on a proposal section, diagram caption or guided stop. The worker exits after 90 seconds idle. Stopping a pending narration cancels synthesis. The browser plays mono 24 kHz WAV using the existing reviewer session.

The installer pins the platform-specific sherpa-onnx Node runtime to 1.13.8. It supports the English pronunciation data shipped with the model archives. Version 2 changed that interface. The installer checks archive digests before extraction and retains the upstream files. Kokoro 82M v1.0 INT8 is an optional selection. Its worker configuration was exercised with a fixture. The real-model measurements below cover Kitten on Linux x64.

- `node bin/janotate.mjs voice install kitten --data .janotate/schema-demo` downloaded and enabled Kitten for the existing demo. Model and runtime archives totaled 42,322,297 bytes. Their extracted directories used 79,094,885 bytes by `du -sb`. A second install with network access disabled inside the installer reused the cache.
- Three POSTs to the demo speech endpoint synthesized the same diagram caption on an AMD EPYC 9254. The first response took 2.51 s. Warm responses took 2.40 s and 2.28 s. Each contained about 5.2 s of playable audio. The worker's peak RSS across those three requests was 239 MiB. A separate cancellation check completed a concurrent health request in 5 ms and observed worker exit within 28 ms of the HTTP client abort.
- `node tests/voice.bench.ts kitten` exercised the production service directly. One cold request took 2.93 s and two warm requests took 1.44 s and 1.55 s. Each generated 5.19 s of non-silent mono PCM audio. Timing varies with server load.
- `npm test` passed all 34 tests, including Chromium checks for pause, resume, cancellation, preparing one following passage during playback, and recovery from a failed request. `npm run typecheck` and `npm run lint -- --deny-warnings` passed. A separate Chromium session played the real Kitten output on port 33419, paused, resumed and stopped it, and recorded zero off-origin requests. The review fit widths of 360 and 1440 px.
- `npm_config_offline=true node tests/package.smoke.ts` rebuilt and installed the package from the local npm cache, rendered a review in 1,295 ms and opened the packaged read-aloud guide. `npm pack --dry-run --ignore-scripts --json` reported 1,888,906 bytes compressed and 4,855,448 bytes unpacked. Narration added 14,849 compressed bytes over the measured baseline. The tarball contains the worker script. Model weights and native binaries are downloaded only through the voice installer.

## Home and review actions

The root URL now opens a branded landing page with the six most recently active open workspace and session reviews, a direct resume link and a quick start for empty projects. The searchable decision log lives at `/decisions`. The landing artwork uses the approved 512 px raster emblem selected in `packages/ui/src/theme.css`.

**Voice** in the workspace header opens project-wide settings for Kitten Nano, Kokoro and Off. Local reviewers explicitly choose **Install and use** for a missing pack. Hosted reviewers can switch to packs installed by the server operator. Changing the model interrupts active narration. Section comment and speaker controls sit alongside their headings. **More review actions** beside Submit contains **End without submitting…**. Confirming returns a cancelled status to the agent, preserves saved answers and comments, and discards unsaved edits.

`npm run build`, `npm run typecheck`, `npm run lint -- --deny-warnings` and the final `npm test` passed (38 tests). Tests cover landing navigation, the hosted recent-reviews feed, voice settings, heading controls, keyboard confirmation and the agent's cancelled result. An earlier parallel test run hit a CLI startup timeout in a temporary project. The rerun passed and the temporary process was closed. `npm_config_offline=true node tests/package.smoke.ts` opened the packed review in 1,156 ms and verified the shipped docs. On port 33419, Chromium opened both existing reviews from the landing flow, checked the header at 320 and 1280 px and focused the proposal comment field on a dark 360 px viewport. The demo still uses Kitten.

## Narrated playback

Diagram walkthroughs and captioned Lottie animations have a split Play button. The primary action plays silently. The arrow offers **Play with audio**, or **Set up audio** when the project needs a voice. Narration paces diagram highlights, and a captioned animation starts moving on audible playback. Pause and Resume keep the current clip. A Lottie item can supply a plain-text `caption` or use its existing composition name.

The browser shares one narration sequence across text chunks and diagram steps. The first nonempty bytes of the current WAV trigger preparation of the next clip, including across step boundaries. Buffering holds at one clip ahead. A paused or interrupted review keeps its place or cancels pending work as appropriate. The speech worker adds pauses directly to the audio so timing survives chunk boundaries. On the live Linux demo, Kokoro produced measured pauses of 120 ms for a comma, 300 ms for a full stop, 450 ms for a newline and 700 ms for a paragraph break in the same WAV.

Chromium exercised the real Kokoro walkthrough at 320 px on port 33419. The second caption request started 2 ms after the first bytes of the first caption arrived, 7.0 seconds before its playback ended. Highlights advanced after each caption finished. The deterministic streaming test in `tests/playback-narration.test.ts` holds an incomplete WAV open after its first byte to check timing and the one-clip limit independently of machine speed.

`npm test` passed all 44 tests. `npm run build`, `npm run typecheck` and `npm run lint -- --deny-warnings` passed. `npm_config_offline=true node tests/package.smoke.ts` rebuilt and installed the package and opened the shipped review and docs. Live Chromium playback also verified the Lottie menu, pause, resume and replay with zero off-origin requests. A separate Kitten synthesis of the same punctuation sample had the same measured pauses as Kokoro.

## Guided review, PR review and agent discovery

The full-review guide browses subitems in review order. It reads current choices and draft values and controls the same diagram or animation playback as the item. It can jump to tables, columns, hunks, findings and active discussion. The Threads inbox shows each anchor, reply count and latest reply, with recently active conversations first. The home page offers the exact MCP endpoint and the setup guide. Missing review links now lead back to the workspace.

MCP initialization offers a workflow, tool descriptions and 20 discoverable resources covering the workflow, catalog and 18 native item kinds. The CLI serves the same references offline with `janotate context [kind]`. `janotate skill install` adds the skill to the calling project and preserves local edits. An independent agent used the shipped skill to open a proposal, receive an anchored question, reply, resume the wait and read the final result over stdio.

The native `pr_review` kind accepts the local feynman-review skill’s built version 2 report. It organizes changes by meaning, connects findings to old and new lines, verifies the file and hunk ledger, and returns an explicit verdict plus anchored comments through MCP. A PR review stays local. Producing a report and submitting anything to a forge remain agent or reviewer actions. The included receipt-retry example passed the original skill’s gate with three files, three hunks and zero warnings. Use `janotate review-pr --example` or pass a report path.

A project can explicitly opt into ElevenLabs-compatible speech with its own API base URL, model ID, voice ID and key. The server stores credentials in a user-private settings file and streams audio to the reviewer. Hosted endpoint changes are operator-only. This extends the local-first baseline for users choosing an external speech service. The local model remains selected on the demo. Verification used an isolated compatible HTTP service and real MP3 decoding in Chromium. No live provider credentials or paid account were used.

`npm test` passed 55 tests with zero failures or skips, including provider, browser, guide, PR ledger and both MCP transport tests. `npm run build`, `npm run typecheck` and `npm run lint -- --deny-warnings` passed. `npm_config_offline=true node tests/package.smoke.ts` installed the packed build, opened a decision in 1,316 ms, read a packaged agent reference and imported the packaged PR example. The skill-creator validator passed. Chromium checked the live home, PR finding navigation and voice form at 320 px in dark mode and 1360 px in light mode. The docked guide displays the full 77 px finding title at desktop width. The demo runs on port 33419 with the PR example alongside the existing motion and architecture reviews.

## PR annotations and documentation images

PR reviewers can quote report text, comment on a coverage file or linked change-map node, click a code row, or mark an inclusive line range on the old or new side of a hunk. The range can span diff pages. Source markers and the discussion panel navigate in both directions. Whole-PR comments and targeted drafts stay separate as the reviewer changes locations. New threads validate their source against the current report. Replies to an earlier thread retain its original ledger and wording. A passage that no longer matches its saved context displays the original quote and a change notice.

The documentation has 28 Chromium captures across all 18 item pages and five guides. The PR page shows an annotated finding, a three-line diff range, and the resulting agent discussion. The generator uses the documented examples in a disposable workspace.

On Node 24.22.1, `npm run screenshots` generated all 28 images. `npm run build`, `npm run typecheck`, `npm run lint -- --deny-warnings` and `npm test` passed (59 tests, zero skipped). The offline package check, `npm_config_offline=true node tests/package.smoke.ts`, opened a decision and the packaged PR example. Live Chromium checks exercised passage selection, range selection, source focus and horizontal fit on the existing review at 320 px in dark mode and 1360 px in light mode. The project demo continues to use port 33419.

## Workspace visual refinement

Light and dark themes now use indigo for active navigation and review actions, blue for source references, and a muted teal for outcomes and agent replies. The home page pairs the approved Janotate emblem with a compact introduction and places open reviews beside the connection panel on wide screens. The review header combines progress and status. Single-item reviews omit the item switcher and pager. The decision log separates the decision question, answer and date, and each result opens its source item.

PR summaries pair Before and After. Long diff lines scroll inside their evidence panel on a 320 px phone, and supported languages have syntax highlighting. The guide wraps long stop titles. The discussion groups each author, timestamp and reply action, with one composer for the selected location.

On Node 24.22.1, `npm run build`, `npm run typecheck`, `npm run lint -- --deny-warnings` and `npm test` passed (59 tests, zero skipped). `npm run screenshots` generated 29 images, including the home page for Quick start. `npm_config_offline=true node tests/package.smoke.ts` verified the packed CLI, documentation, agent context and PR example. All 29 packaged screenshots match their source images. Chromium checked the home and PR review on port 33419 in both themes at phone, tablet and desktop widths. Eight sampled text/background pairs per theme measured at least 4.83:1 contrast. A disposable workspace verified decision search, clearing a search and opening the matching source item.

## Paper crane motion example

The Lottie interface page links to the original 7.2-second scene in `packages/docs/public/examples/paper-crane.json`. Its four named markers are guide stops. A live Janotate review on port 33419 played all 216 frames, sought to the lake marker, and selected frames 134–145 for annotation. Chromium also checked horizontal fit at 360 px and eight individual frames. `npm run build` passed. `node --test tests/lottie-review.test.ts tests/lottie-audio.test.ts` passed all five tests. The separate Skottie editor was unavailable locally.

## Release publisher

The GitHub release workflow uses @samyx/publish-kit 0.0.0-pre.1. Its one-member staging workspace contains the verified Janotate CLI package. A beta dry run selected one package and packed 178 files. A disposable loopback registry received and verified the publish-kit output, and `node tests/package.smoke.ts` passed against the tarball from that registry. Public npm publication is pending a versioned release and npm trusted-publisher setup.

## Review authoring feedback

Proposal bodies, decision prompts, option trade-offs and shared item context render Markdown. Authors can group related items, use stable item and section links, compare source versions side by side, and supply custom language keywords in code editors. Display-only HTML supports passage comments on an inert subset of markup. The CLI validates, previews, opens and closes review files or IDs. An untouched item accepts a silent correction. After a reviewer answers or comments, revisions require an explanation. Workspace startup reports the MCP URL and creates a workspace-local ignore file that allows decision exports.

On Node 24.22.1, `npm run build`, `npm run typecheck`, `npm run lint -- --deny-warnings`, and `npm test` passed (60 tests, zero skipped). `node --test tests/review-authoring.test.ts` also passed with an additional browser assertion for a saved HTML passage comment. `npm_config_offline=true node tests/package.smoke.ts` passed. The PML retry-policy example is in `packages/docs/public/examples/authoring-review.json`. This update is available in the local build, pending release.

## Review controls and visual refinement

Dropdowns, checkboxes, radio groups and sliders now use shared Base UI components, with the existing Input component for text and number fields. Review cards and outline icons share color roles for proposals, decisions and source material. Selected options, inline code and changed lines have distinct treatments in both themes.

On Node 24, the build, typecheck, lint with warnings denied and all 60 tests passed. The screenshot command refreshed 29 documentation images. Chromium checked the home and review pages at 360px and 1200px in both themes without horizontal overflow. Five sampled review chip and diff text/background pairs in each theme measured at least 4.83:1 contrast. The local demo remains on port 33419.

## Reading and disclosure refinement

Proposal sections now have a distinct reading hierarchy, with serif section titles, semantic Markdown headings, and a 65-character maximum paragraph measure. Code comparisons, diff hunks, and PR context, evidence and file rows share a full-width disclosure heading with a visible toggle and relevant metadata. Existing guide navigation and anchored comments continue to open their targets.

The build, typecheck, lint with warnings denied, and 60 tests passed. The docs screenshot command refreshed 29 images. On the live retry-policy review, Chromium opened and closed the comparison using Enter and Space at 320px and 1240px in both themes and checked each viewport for horizontal overflow.

## Decision choices and empty discussion

Unchecked radio and checkbox outlines share a dedicated contrast token. In the rendered decision card, the light theme improved from 2.02:1 to 3.78:1 and the dark theme measured 3.76:1. At 320px, wrapped option titles and trade-offs align with each other, and the comment button sits beside the option title. Each radio exposes the option title as its name and the trade-offs and recommendation as its description. The empty discussion view has a return action that restores keyboard focus to Items.

The build, typecheck, lint with warnings denied and all 60 tests passed. A disposable workspace confirmed keyboard selection, return focus and horizontal fit at 320px in light mode and 1240px in dark mode.

## shadcn review controls

The review and layout switches use the shadcn Base Nova Toggle Group. Item kinds, recommendations and thread counts use Badge, and the discussion composer uses Input Group. The components are local registry sources wired to the existing Base UI runtime and class helper. Shared controls use the project theme and the workspace's existing appearance setting.

The build, typecheck, lint with warnings denied and all 60 tests passed. Chromium checked keyboard switching, focus layout, typing a comment and horizontal fit at 320px and 1240px. The documentation capture command refreshed 29 images.

## Composable review content

Items, decision options and proposal sections accept ordered Markdown, table, code and diff blocks. Existing text fields still work. Section narration and passage annotations share the rendered content, and decision submission still returns the chosen option ID. The local review UI uses tighter card, option and composer spacing. Markdown supports pipe tables, task lists, headings, reference links and strikethrough. Executable MDX is deferred. Typed blocks provide composition without executing agent-authored JavaScript in the workspace.

Agents can discover the authoring reference and a full decision payload via MCP at `janotate://agent/content`, via `janotate context content`, and in the bundled docs. The tool descriptions, catalog, project skill and llms.txt now guide authors from the desired response to an item kind and its evidence.

On Node 24, `npm run build`, `npm run typecheck`, `npm run lint -- --deny-warnings`, `npm test` (62 passed), and `npm_config_offline=true node tests/package.smoke.ts` passed. `npm run screenshots` refreshed 29 images. Chromium rendered the mixed decision at 320px and 1240px without horizontal page overflow. The local server on port 33419 served the new MCP reference. Pending public release.

## Advanced release rehearsal

The reusable release-rehearsal.json example contains two diagrams, five scenarios and nineteen walkthrough steps, followed by a timeout decision and a rehearsal plan. Mermaid-style edge labels appear on the canvas and in the keyboard connection selector. Comments still identify a connection by endpoints and variant. Return edges in flow diagrams use side handles and larger flows get a taller viewport.

On Node 24, the build, typecheck, lint with warnings denied and all 63 tests passed. CLI preview validated the example without warnings. Chromium reached the final step of every scenario at 360px and 1240px, with no horizontal page overflow. An integration test saved a comment against the low-traffic timeout edge and verified its anchor over MCP. The docs include the downloadable review and a captured frame of the resampling loop.

## Git history planner

The git_history item accepts branch-exclusive linear stacks above one shared base. Reviewers move, copy, cherry-pick or add commits and undo placements. Submitted plans include deterministic commit references, the snapshot revision and expected branch tips. The agent checks those tips before acting. Merge histories and repository execution are outside this planner's scope.

On Node 24, `npm run build`, `npm run typecheck`, `npm_config_offline=true npm run lint -- --deny-warnings` and `npm test` passed. `node --test tests/git-history.test.ts` exercised Chromium drag-and-drop, keyboard placement, all four operations, undo, draft reload, MCP retrieval and submission retries. CLI preview validated the packaged git-history.json example without warnings. Chromium verified all three example branches on the local server.

## Git ancestry views and conversational review

Branches shows one node per ref. Commits shows commit ancestry and tip labels. Both accept whole-branch restacks, preserve the identities of moved commits and descendants, and reject cycles. Optional snapshot parent refs describe branches stacked on another branch's tip. Merge commits and interior forks remain outside the snapshot format.

Guide is available on every review. An agent can provide Markdown in each item's guide field and start the review in Guide by supplying it on the first item. The reviewer can explore topics, exchange free-form messages with the connected agent, and open a structured item. Discussions use the existing MCP cursor and reply protocol.

On Node 24, the production build, typecheck and lint with warnings denied passed. All three tests in `node --test tests/git-history.test.ts` passed. Chromium verified reviewer-to-agent discussion, live replies, graph mode changes, cycle rejection, pointer and keyboard moves, persistence and MCP readback. The guided-stacks.json CLI preview had no warnings. The local demo rendered at 375px and 1280px without horizontal page overflow.

The complete regression suite passed with `node --test --test-concurrency=4 tests/*.test.ts`.

## Branch-head editing

Commit view marks branch heads with a badge, a filled graph node and a tinted row. The commit title and branch handle expose different selection and drag scopes. Original and Planned compare the snapshot with the queued edits. On Node 24, `npm run build`, `npm run typecheck`, `npm_config_offline=true npm run lint -- --deny-warnings`, and `node --test tests/git-history.test.ts` passed. Chromium verified that moving a head commit updates the head badge and that Original restores its initial position.

## Review layout simplification

The desktop rail leads with the outline and contains workspace navigation and preferences. Outline search appears for reviews with six or more items. The conversational Guide uses one topic picker and hides the separate step navigator while reading a conversation. The review header retains submission, progress, state, session and connection information.

On Node 24, `npm run build`, `npm run typecheck`, `npm_config_offline=true npm run lint -- --deny-warnings`, and `node --test --test-concurrency=3 tests/git-history.test.ts tests/visual-review.test.ts tests/journey-dock.test.ts tests/live-workspace.test.ts` passed. Chromium compared the guided-stacks demo before and after at 1280px and 375px. The conversation card starts 44px higher on desktop and 71px higher on mobile, with the mobile composer and Send message button visible together at 375×820.

## Flat application surfaces

Removed decorative CSS gradients from the application, shortened the home introduction, flattened the conversation layout and simplified the review tabs. Branch tips retain their solid highlight and selected diff lines retain their change colors and gain an outline.

On Node 24, `npm run build` and `node --test --test-concurrency=3 tests/home.test.ts tests/recent-reviews.test.ts tests/git-history.test.ts tests/pr-range.test.ts tests/visual-review.test.ts` passed. Live Chromium checks confirmed solid home and review surfaces in light and dark modes at 375px and 1280px, with no horizontal page overflow.

## Logo rendering and Phonon narration

Vite now emits the SVG emblem as a same-origin file so the app's image policy permits it. Chromium screenshots of the live home emblem contained 2,139 original navy pixels in each theme after rebuilding, up from zero.

Voice settings and the CLI support Phonon 40M English through Gradium's loopback speech server. Janotate verifies the loaded checkpoint before sending text. The model weights are gated (HTTP 401 here); this machine needs authorized access or a local checkpoint to activate real narration. The setup command is in the Read aloud guide. Build, typecheck, lint with warnings denied and the eight targeted tests passed (`node --test --test-concurrency=3 tests/{phonon,voice-http,voice-settings-ui,elevenlabs,home}.test.ts`). Phonon transport was tested with a loopback fixture.

## Transparent logo and quieter palette

Removed the light logo backing and regenerated both PNG icons with alpha. The original navy SVG is used in light mode, with a muted blue treatment on dark surfaces. Base surface RGB channels were reduced by 10% in both app themes. Primary action and accent HSL saturation was reduced by 36%.

The production build and all three tests in `node --test tests/home.test.ts tests/visual-review.test.ts` passed. Live Chromium pixel comparisons on Home and Docs verified that the background around the logo matches the underlying page in both themes.

## Additional palette adjustment

Reduced surface HSL lightness by another 10% and theme color saturation by 20% from the previous palette in the app and docs. Adjusted light-theme foregrounds for contrast. The production build and all three tests in `node --test tests/home.test.ts tests/visual-review.test.ts` passed. Chromium checked body, muted, accent, primary-button and sidebar text contrast on the live app in each theme. The lowest measured ratio was 5.12:1.

## Guided review workspace redesign

Guide now pairs a topic discussion with its underlying review item. Git topics preview the current branch stack, including pending operations on the current revision. Structured topics preview their sections or choices. Desktop reviewers can hide the sidebar and each item's discussion independently; selecting an annotation restores the discussion. Collapsing the panel preserves its draft. The home resume action now identifies the latest active review.

The production build, typecheck and lint with warnings denied passed. Chromium verified the live guide and Git editor at 320px in dark mode and 1280px in light mode, including keyboard sidebar toggling, preserved discussion drafts and no page overflow. The checked body, muted, accent, button and sidebar text pairs maintained at least 5.12:1 contrast. During the regression run, two browser checks could advance before their elements rendered; they now wait for the commit row and dropdown option.

All 12 targeted tests passed with `node --test --test-concurrency=2 tests/{git-history,advanced-guide,annotation-tool,pr-passage,home,visual-review,live-workspace}.test.ts`.

## Split-pane review studio

Guide opens the selected topic's live editor alongside its conversation. The outline and topic picker navigate the same selection. The discussion divider supports dragging and arrow keys. Small screens switch between artifact and discussion while preserving both drafts. Items and Guide share an editor instance. Git rows pair each branch label with its lane color and show branch-head status beside the commit ID.

The production build, typecheck and lint with warnings denied passed. All 12 tests passed with `node --test --test-concurrency=2 tests/{git-history,advanced-guide,annotation-tool,pr-passage,home,visual-review,live-workspace}.test.ts`. The Git browser test covers keyboard resizing and unsaved editor and discussion state across layout changes. Live Chromium checks on port 33419 exercised pointer resizing, outline navigation and mobile artifact selection at 320, 375, 1280 and 1440 pixels across light and dark themes. All four viewport checks completed with zero page errors and no horizontal page overflow.

## Workspace redesign

The landing page now provides title and mode filters, a featured review and a link to its visual map. A shared header links the workspace, decision log and documentation and opens a keyboard-accessible review finder. Overview uses the review's data for branch topology, code, diffs, choices and proposal outlines. Reviewers can filter by remaining work, open an item, or follow a recent conversation. Threads supports searching by message or item. The decision log groups confirmed answers by date.

All 67 tests passed with `node --test --test-concurrency=3 tests/*.test.ts`. The workspace browser test covers the finder shortcut, keyboard result selection, review map, remaining filter and saved answers. The Git test scrolls its destination into view before starting a native drag. `npm run typecheck` and `npm_config_offline=true npm run lint -- --deny-warnings` passed. Live Chromium checks followed the library, map, editor, Guide, Threads and decision log at widths of 320, 375, 700, 768, 1024 and 1440 pixels. The checked routes reported zero page errors or horizontal page overflow. The documentation capture command generated 31 images in a temporary directory. The quick start ships updated workspace and review-map images from that run.

## Workspace visual refinement

The light workspace uses warm paper and ink, with plum and teal separating technical and document previews. The dark theme carries the same accents. Display titles use a local serif stack. The landing cover frames the supplied logo with three portal shapes, with hover motion gated by the reduced-motion preference. The map highlights the next unanswered item and matches Git branch labels to lane colors.

The production build, typecheck, lint with warnings denied, and all seven tests in `node --test --test-concurrency=2 tests/{home,git-history,visual-review,live-workspace}.test.ts` passed. Live browser checks exercised widths of 320, 375, 700, 768, 1024 and 1440 pixels. Updated library and overview screenshots are included in the built docs.

## Branch canvas and review masthead

The branch editor lays out the shared base and descendants from left to right. Selecting a branch exposes its stack targets. The commit editor retains the row layout for precise placement. Opening a review with `gitView=branches` selects the branch canvas. The workspace cover and review masthead use a shared indigo field and portal outlines.

The production build, typecheck, lint with warnings denied and the Git, home and visual-review test files passed. Live Chromium checks opened the branch-view link, selected feature/search and verified five graph nodes without page overflow at 1440px in light mode and 375px in dark mode.

## Proposal reader and plan outline

Multi-section proposals now have a section menu that moves keyboard focus to the chosen heading. Sections show the number of anchored threads and link to the first one. The plan map uses colored stage lanes on a dark canvas. The Field Notes demo combines the documented proposal and rollout plan on the existing workspace at port 33419.

The production build, typecheck, lint with warnings denied and all six tests from `node --test --test-concurrency=2 tests/{annotation-tool,visual-review,live-workspace,advanced-guide}.test.ts` passed. Live Chromium checks on 1440px light and 375px dark screens jumped to the third proposal heading, verified focus, moved to the second plan stage and checked page width.

## Astra dark appearance

Dark appearance uses an offline starfield and an original ringed-planet render. Review surfaces and controls use violet tonal layers, highlight edges and shadows. The planet responds to fine pointer movement. Reduced motion keeps the artwork fixed and disables the new lift and press transitions. Existing appearance preferences still apply.

The production build, typecheck, lint with warnings denied, and all seven tests in `node --test --test-concurrency=2 tests/{home,git-history,visual-review,journey-dock}.test.ts` passed. Live Chromium checks verified the dark home and review map, local artwork decoding, pointer response, reduced motion, switching back to light, and no page overflow at 1440px and 375px. The primary home action measured 8.12:1 text contrast.

## Deep-space workspace

Dark mode now places navigation, review cards, the artifact editor, and the discussion on separate shadowed surfaces over a continuous plum starfield. First-time visitors start in dark mode. Saved appearance preferences take precedence, and an explicit `?appearance=dark` link selects dark mode.

`npm run build`, `npm run typecheck`, and `npm_config_offline=true npm run lint -- --deny-warnings` completed successfully. Chromium checked the home, overview, studio, focused proposal, and decision log at 320, 375, and 1440 pixels for page overflow and borderless main surfaces. The home, Git history, journey dock, and live workspace tests passed. The combined run interrupted the visual review suite, and `node --test tests/visual-review.test.ts` subsequently passed both tests.

## Sunlit light appearance and deeper night palette

Light appearance uses a cream and amber canvas, a CSS-rendered sun with orbital rings, copper actions, and warm floating surfaces. Dark appearance deepens the purple gradient and panels. Both share the same responsive layout. `npm run build` passed. Live Chromium checked both appearances on the home, overview, studio, focused proposal, and decision log at 320, 375, and 1440 pixels. Minimum home primary-action text contrast across the two gradient endpoints measured 5.76:1 in light mode and 6.97:1 in dark mode.

## Grouped workspace controls

Navigation, review tabs, Git and schema switches, and the playback and submission split buttons share gradients at the group level. Selected controls use sage in light appearance and blue-teal in dark appearance, with a second indicator on pressed segments. Live Chromium measured selected tab text at 6.89:1 and 7.91:1 respectively. Five views fit at 320, 375 and 1440 pixels in each appearance. The production build passed. Home and both media suites passed in the serial browser run. The narrow-header test timed out once while builds were running and passed when the visual-review suite was rerun.

## Sun palette refinement

Sun mode now uses a pale blue sky with gold concentrated around the sun, pearl cards, navy text, and iris actions. Periwinkle selections distinguish the current view from green review status. The production build passed. Chromium checked home, overview, studio, focused proposal, and decisions at 320, 375 and 1440 pixels in both themes. Pixel samples behind rendered light-mode text gave minimum contrast ratios of 11.98:1 for the large home heading, 13.69:1 for a review card title, 6.34:1 for the primary actions, 7.75:1 for the selected tab, and 5.76:1 for the open-state badge.

## 0.1.0-beta.2 release candidate

The beta includes guided and Git history reviews, structured content and agent authoring tools, server-side Phonon support, and the Sun and Deep Space workspace designs. Node 24 typecheck, lint, production build, packed CLI smoke test, and the publish-kit beta dry run passed locally.
