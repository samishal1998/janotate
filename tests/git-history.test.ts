import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { start } from '../packages/server/src/http.ts'
import {
  historySnapshot,
  replayHistory,
} from '../packages/core/src/git-plan.ts'
const fixture = JSON.parse(
  readFileSync('packages/docs/public/examples/git-history.json', 'utf8'),
)
const { snapshot } = fixture.items[0]
const [search, release, obs] = snapshot.branches
test('snapshot identities and replay bounds', () => {
  assert.throws(() =>
    historySnapshot.parse({ ...snapshot, branches: [search, search] }),
  )
  assert.throws(() =>
    replayHistory(snapshot, [
      {
        action: 'move',
        source: search.commits[0].id,
        from: release.ref,
        to: obs.ref,
        before: null,
      },
    ]),
  )
  assert.throws(() =>
    replayHistory(snapshot, [
      { action: 'add', subject: 'New commit', to: obs.ref, before: 'plan:1' },
    ]),
  )
  assert.deepEqual(replayHistory(snapshot, []).get(search.ref), search.commits)
})
test('drag, keyboard placement, undo, save, reload and retrieve ordered Git intent', async () => {
  const data = mkdtempSync(join(tmpdir(), 'git-review-'))
  const server = await start(data, 0, false, resolve('dist'))
  const browser = await chromium.launch()
  const client = new Client({ name: 'git-review', version: '1' })
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL('/mcp', server.origin)),
    )
    const opened = (
      await client.callTool({ name: 'review_open', arguments: fixture })
    ).structuredContent
    const page = await browser.newPage()
    await page.goto(opened.url)
    const button = (name: string) =>
      page.getByRole('button', { name, exact: true })
    const row = (name: string) =>
      page.locator('.git-commit').filter({ hasText: name })
    const head = (subject: string) =>
      page.locator('.git-tree-row[data-head]').filter({ has: row(subject) })
    await row('Trace slow queries').waitFor()
    assert.equal(await head('Trace slow queries').count(), 1)
    assert.equal(await head('Expose search endpoint').count(), 0)
    await row('Trace slow queries').click()
    await page
      .getByRole('status')
      .filter({ hasText: 'Move commit ' + search.commits[2].id.slice(0, 8) })
      .waitFor()
    await button('Branch feature/search').click()
    await page
      .getByRole('status')
      .filter({ hasText: 'Restack feature/search with its descendants' })
      .waitFor()
    await button('Branch feature/search').click()
    const dropTarget = button('Place at tip of observability')
    // Bring both rows into view before pointerdown so Chromium starts a native drag.
    await dropTarget.scrollIntoViewIfNeeded()
    await row('Trace slow queries').dragTo(dropTarget)
    await page.getByText('Move queued on observability.').waitFor()
    assert.equal(await head('Expose search endpoint').count(), 1)
    await button('Original').click()
    assert.equal(await head('Expose search endpoint').count(), 0)
    assert.equal(
      await row('Trace slow queries').getAttribute('draggable'),
      'false',
    )
    await button('Planned').click()
    assert.equal(await head('Expose search endpoint').count(), 1)
    await button('Cherry-pick').click()
    await row('Correct timeout units').focus()
    await page.keyboard.press('Enter')
    await button('Place before Index document titles').focus()
    await page.keyboard.press('Enter')
    await button('Copy').click()
    await row('Expose search endpoint').click()
    await button('Place at tip of observability').click()
    await button('Add').click()
    await page.getByLabel('New commit subject').fill('Write rollout notes')
    await button('Place at tip of feature/search').click()
    await button('Undo last').click()
    await page.getByLabel('New commit subject').fill('Document rollout')
    await button('Place at tip of feature/search').click()
    await button('Save answer').click()
    await page.getByText('confirmed', { exact: true }).first().waitFor()
    await page.reload()
    await page.getByText('Planned operations · 4').waitFor()
    await button('Submit review').click()
    await page.getByText('Review submitted').waitFor()
    const result = (
      await client.callTool({
        name: 'review_get',
        arguments: { review_id: opened.review_id },
      })
    ).structuredContent.result
    const value = result.answers[0].value
    const resubmit = (plan) =>
      page.request.post(server.origin + '/api/review/' + opened.review_id, {
        headers: { Origin: server.origin },
        data: { [result.answers[0].item_id]: plan },
      })
    assert.equal((await resubmit(value)).status(), 200)
    assert.equal((await resubmit({ ...value, operations: [] })).status(), 400)
    assert.deepEqual(
      value.operations.map((op) => op.action),
      ['move', 'cherry_pick', 'copy', 'add'],
    )
    assert.equal(value.expected_tips[obs.ref], snapshot.base)
    assert.equal(value.expected_tips[search.ref], search.commits[2].id)
    assert.equal(value.operations[1].before, search.commits[0].id)
    assert.deepEqual(
      replayHistory(snapshot, value.operations)
        .get(search.ref)
        .map((c) => c.id),
      ['plan:2', search.commits[0].id, search.commits[1].id, 'plan:4'],
    )
  } finally {
    await browser.close()
    await client.close()
    server.close()
    rmSync(data, { recursive: true })
  }
})

test('guide discussion and whole-branch moves round trip through the same review', async () => {
  const data = mkdtempSync(join(tmpdir(), 'guided-stacks-'))
  const server = await start(data, 0, false, resolve('dist'))
  const browser = await chromium.launch()
  const client = new Client({ name: 'guided-test', version: '1' })
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL('/mcp', server.origin)),
    )
    const payload = JSON.parse(
      readFileSync('packages/docs/public/examples/guided-stacks.json', 'utf8'),
    )
    const opened = (
      await client.callTool({ name: 'review_open', arguments: payload })
    ).structuredContent
    const page = await browser.newPage()
    await page.goto(opened.url)
    const guide = page.getByRole('region', { name: 'Agent guide' })
    const divider = guide.getByRole('separator', { name: 'Discussion width' })
    await divider.focus()
    await page.keyboard.press('ArrowLeft')
    assert.equal(await divider.getAttribute('aria-valuenow'), '31')
    await guide.getByRole('button', { name: 'Add', exact: true }).click()
    await guide.getByLabel('New commit subject').fill('Rehearse release')
    const composer = guide.getByLabel('Message to the agent')
    await composer.fill('Draft about this stack')
    await page.setViewportSize({ width: 375, height: 812 })
    await guide.getByRole('button', { name: 'Artifact', exact: true }).click()
    assert.equal(
      await guide.getByLabel('New commit subject').inputValue(),
      'Rehearse release',
    )
    assert.equal(await composer.isVisible(), false)
    await guide.getByRole('button', { name: 'Discussion', exact: true }).click()
    assert.equal(await composer.inputValue(), 'Draft about this stack')
    await page.setViewportSize({ width: 1280, height: 720 })

    await guide.getByRole('combobox', { name: 'Discussion topic' }).click()
    await page.getByRole('option', { name: 'Rollout and tracing' }).click()
    await guide
      .getByLabel('Message to the agent')
      .fill('Can tracing ship first?')
    await guide.getByRole('button', { name: 'Send message' }).click()
    await guide.getByRole('log').getByText('Can tracing ship first?').waitFor()
    const event = (
      await client.callTool({
        name: 'review_wait',
        arguments: {
          review_id: opened.review_id,
          after_comment: 0,
          wait_seconds: 1,
        },
      })
    ).structuredContent
    const parent = event.comments[0]
    assert.equal(parent.item_id, opened.item_ids[1])
    await client.callTool({
      name: 'discussion_reply',
      arguments: {
        review_id: opened.review_id,
        item_id: parent.item_id,
        parent_id: parent.id,
        reply: 'Yes. Measure latency before enabling search.',
      },
    })
    await guide
      .getByRole('log')
      .getByText('Yes. Measure latency before enabling search.')
      .waitFor()
    await guide.getByRole('combobox', { name: 'Discussion topic' }).click()
    await page
      .getByRole('option', { name: 'Prepare the search release' })
      .click()
    await guide.getByRole('button', { name: 'Open git history' }).click()
    assert.equal(
      await page.getByLabel('New commit subject').inputValue(),
      'Rehearse release',
    )
    await page.getByRole('button', { name: 'Move', exact: true }).click()

    const button = (name: string) =>
      page.getByRole('button', { name, exact: true })
    const ref = (s: string) => button('Branch ' + s)
    await button('Branches').click()
    assert.equal(await page.locator('.git-tree circle').count(), 5)
    await ref('feature/search').dragTo(ref('search-ui'))
    await page
      .getByText('Choose a parent outside the moving branch stack.')
      .waitFor()
    await ref('feature/search').dragTo(ref('release/maintenance'))
    await page
      .getByText('Moved feature/search onto release/maintenance.')
      .waitFor()
    await ref('search-ui').click()
    await page.getByText('Based on feature/search').waitFor()
    await button('Commits').click()
    assert.equal(await page.locator('.git-tree circle').count(), 6)
    await ref('observability').focus()
    await page.keyboard.press('Enter')
    await button('Stack onto feature/search').focus()
    await page.keyboard.press('Enter')
    await button('Save answer').click()
    await page.getByText('confirmed', { exact: true }).first().waitFor()
    await page.reload()
    await guide.getByRole('button', { name: 'Open git history' }).click()
    await page.getByText('Planned operations · 2').waitFor()
    const review = (
      await client.callTool({
        name: 'review_get',
        arguments: { review_id: opened.review_id },
      })
    ).structuredContent.review
    assert.deepEqual(review.items[0].value.operations, [
      { action: 'move_branch', branch: search.ref, onto: release.ref },
      { action: 'move_branch', branch: obs.ref, onto: search.ref },
    ])
  } finally {
    await browser.close()
    await client.close()
    server.close()
    rmSync(data, { recursive: true })
  }
})
