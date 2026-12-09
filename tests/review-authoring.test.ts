import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

test('file authoring, passage annotations, comparisons, quiet corrections and close', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'janotate-author-')),
    bin = resolve('bin/janotate.mjs')
  const run = (...args: string[]) =>
    JSON.parse(
      execFileSync(process.execPath, [bin, ...args, '--json'], {
        cwd: dir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }),
    )
  const input = JSON.parse(
    readFileSync('packages/docs/public/examples/authoring-review.json', 'utf8'),
  )
  input.items.push({
    kind: 'html',
    title: 'Reference',
    display_only: true,
    html: '<p>Follow <b>this rule</b>.</p><img src="https://example.invalid/pixel"><script>throw Error("executed")</script>',
  })
  const mixed = JSON.parse(
    readFileSync('packages/docs/public/examples/mixed-decision.json', 'utf8'),
  ).items[0]
  input.items[0].sections.push({
    id: 'costs',
    label: 'Cost comparison',
    content: [
      {
        type: 'markdown',
        text: '## Cost by strategy\n\n| Strategy | Cost |\n| --- | --- |\n| Replay | One lookup |',
      },
    ],
  })
  input.items[2].content = mixed.content
  input.items[2].options = mixed.options
  input.items[2].options[0].typo = true
  const file = join(dir, 'review.json')
  writeFileSync(file, JSON.stringify(input))
  const browser = await chromium.launch(),
    client = new Client({ name: 'author-test', version: '1' })
  try {
    const preview = run('review', 'preview', file)
    assert.match(preview.warnings.join(' '), /items\.2\.options\.0\.typo/)
    assert(!existsSync(join(dir, '.janotate')))
    const { review_id, item_ids, url } = run('review', 'open', file)
    const endpoint = run('--no-open').mcp
    assert.match(readFileSync(join(dir, '.janotate/.gitignore'), 'utf8'), /^\*/)
    await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)))
    const update = () =>
      client.callTool({
        name: 'item_update',
        arguments: {
          review_id,
          item_id: item_ids[0],
          patch: { title: 'Revised delivery contract' },
        },
      })
    assert(!(await update()).isError)
    const read = async () =>
      (await client.callTool({ name: 'review_get', arguments: { review_id } }))
        .structuredContent as any
    assert.deepEqual((await read()).review.comments, [])
    const p = await browser.newPage(),
      requests = []
    p.on('request', (r) => {
      if (r.url().includes('example.invalid')) requests.push(r.url())
    })
    await p.goto(url + '?view=focus#ref-policy')
    const section = p.locator('[data-section="retry"]')
    await section.locator('code').first().waitFor()
    const costs = p.locator('[data-section="costs"]')
    assert.equal(
      await costs
        .getByRole('columnheader', { name: 'Cost', exact: true })
        .count(),
      1,
    )
    assert.equal(
      await costs.getByRole('cell', { name: 'One lookup' }).count(),
      1,
    )
    assert.equal(await section.locator('li').count(), 2)
    assert.equal(
      await section.locator('.rich-added').textContent(),
      '+ RETURN receipt',
    )
    await section.evaluate((el) => {
      const range = document.createRange(),
        code = el.querySelector('p code')
      range.setStart(code.previousSibling, 11)
      range.setEnd(code.firstChild, 7)
      const s = window.getSelection()
      s.removeAllRanges()
      s.addRange(range)
    })
    await p
      .getByRole('button', { name: 'Comment on passage', exact: true })
      .click()
    const composer = p.locator('.kind-proposal textarea')
    await composer.fill('Keep this stable.')
    await p
      .locator('.kind-proposal')
      .getByRole('button', { name: 'Add comment' })
      .click()
    await section.locator('mark').first().waitFor()
    const anchor = (await read()).review.comments[0].anchor
    assert.equal(anchor.section_id, 'retry')
    assert.match(anchor.exact, /receipt$/)
    assert((await update()).isError)
    await p
      .locator('.item-outline a')
      .filter({ hasText: 'Compare the rule' })
      .click()
    await p.getByText('Delivery rule', { exact: true }).click()
    await p.locator('.source-comparison .cm-editor').nth(1).waitFor()
    assert.equal(await p.locator('.source-comparison .cm-editor').count(), 2)
    assert((await p.locator('.source-comparison .tok-keyword').count()) > 0)
    await p
      .locator('.item-outline a')
      .filter({ hasText: 'How should retries' })
      .click()
    const decision = p.locator('.kind-decision')
    await decision.getByRole('cell', { name: 'Never', exact: true }).waitFor()
    assert.equal(
      await decision.locator('.option .rich-added').textContent(),
      '+ return receipts.get(request.id)',
    )
    assert.equal(await decision.locator('.option pre').count(), 2)
    await decision
      .getByRole('radio', { name: 'Send again', exact: true })
      .check()
    assert.equal((await read()).review.items[2].value, 'send')
    await p.getByRole('link', { name: 'retry contract', exact: true }).click()
    await section.waitFor()
    await p.locator('.item-outline a').filter({ hasText: 'Reference' }).click()
    const reference = p.locator('.kind-html')
    await reference.locator('.prose-body strong').evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
    })
    await reference
      .getByRole('button', { name: 'Comment on passage', exact: true })
      .click()
    await reference.locator('textarea').fill('Define the rule.')
    await reference.getByRole('button', { name: 'Add comment' }).click()
    await reference.locator('strong mark').waitFor()
    assert.equal(
      (await read()).review.comments.at(-1).anchor.exact,
      'this rule',
    )
    assert.equal(await p.locator('.kind-html iframe').count(), 0)
    assert.deepEqual(requests, [])
    assert.equal(run('review', 'close', review_id).state, 'cancelled')
    assert.equal(run('review', 'close', review_id).state, 'cancelled')
  } finally {
    await client.close()
    await browser.close()
    const lock = join(dir, '.janotate/server.json')
    if (existsSync(lock))
      process.kill(JSON.parse(readFileSync(lock, 'utf8')).pid, 'SIGTERM')
    rmSync(dir, { recursive: true, force: true })
  }
})
