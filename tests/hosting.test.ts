import { get as httpGet } from 'node:http'
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync, rmSync, readFileSync, readdirSync } from 'node:fs'
import { start } from '../packages/server/src/http.ts'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
const example = (path) =>
  JSON.parse(
    readFileSync(
      'packages/docs/src/content/docs/' + path + '.md',
      'utf8',
    ).match(/```json\n([\s\S]*?)\n```/)[1],
  )
test('hosted reviewer confirms once and agent skips a duplicate using the decision log', async () => {
  const data = mkdtempSync(join(tmpdir(), 'janotate-hosted-')),
    config = {
      host: '127.0.0.1',
      uiToken: randomUUID(),
      mcpToken: randomUUID(),
    }
  await assert.rejects(
    start(data, 0, false, resolve('dist'), { ...config, uiToken: '' }),
    /distinct/,
  )
  const s = await start(data, 0, false, resolve('dist'), config),
    client = new Client({ name: 'agent', version: '1' })
  try {
    for (const token of ['bad', config.uiToken])
      assert.equal(
        (
          await fetch(s.origin + '/mcp', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + token },
          })
        ).status,
        401,
      )
    assert.equal((await fetch(s.origin)).status, 401)
    assert.equal(
      await new Promise((resolve) =>
        httpGet(s.origin, { headers: { host: 'untrusted.invalid' } }, (r) => {
          r.resume()
          resolve(r.statusCode)
        }),
      ),
      403,
    )
    const auth = await fetch(s.origin + '/?token=' + config.uiToken, {
      redirect: 'manual',
    })
    assert.equal(auth.status, 303)
    const cookie = auth.headers.get('set-cookie').split(';')[0]
    await client.connect(
      new StreamableHTTPClientTransport(new URL('/mcp', s.origin), {
        requestInit: {
          headers: { Authorization: 'Bearer ' + config.mcpToken },
        },
      }),
    )
    const open = example('interfaces/decision')
    open.arguments.items[0].tags = ['export']
    const query = example('reference/decisions_query')
    const search = async () =>
      (await client.callTool(query)).structuredContent.decisions
    let questions = 0
    async function askIfNeeded() {
      const known = await search()
      if (known.length) return known[0].answer
      questions++
      const r = (await client.callTool(open)).structuredContent
      const submitted = await fetch(s.origin + '/api/review/' + r.review_id, {
        method: 'POST',
        headers: {
          Cookie: cookie,
          Origin: s.origin,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ [r.item_ids[0]]: { option: 'md' } }),
      })
      assert.equal(submitted.status, 200)
    }
    await askIfNeeded()
    assert.equal(await askIfNeeded(), 'md')
    assert.equal(questions, 1)
    const files = readdirSync(join(data, 'decisions'))
    assert.equal(files.length, 1)
    assert.match(
      readFileSync(join(data, 'decisions', files[0]), 'utf8'),
      /Export format\?/,
    )
    assert(!(await client.callTool(example('interfaces/digest'))).isError)
  } finally {
    await client.close()
    s.close()
    rmSync(data, { recursive: true })
  }
})

test('localhost navigation redirects to the local workspace origin', async () => {
  const data = mkdtempSync(join(tmpdir(), 'janotate-localhost-'))
  const s = await start(data, 0, true, resolve('dist'))
  const alias = s.origin.replace('127.0.0.1', 'localhost')
  try {
    for (const path of [
      '/',
      '/review/example?view=focus',
      '/docs/',
      '/decisions',
    ]) {
      const response = await fetch(alias + path, { redirect: 'manual' })
      assert.equal(response.status, 307)
      assert.equal(response.headers.get('location'), s.origin + path)
    }
    for (const [path, options] of [
      ['/mcp', { method: 'POST', headers: { Origin: 'null' } }],
      ['/api/reviews', { headers: { Origin: 'http://localhost:65534' } }],
      ['/', { headers: { Origin: 'https://untrusted.invalid' } }],
    ] as const) {
      assert.equal((await fetch(alias + path, options)).status, 403)
    }
  } finally {
    s.close()
    rmSync(data, { recursive: true, force: true })
  }
})

test('local forwards accept loopback authorities and require the matching browser origin', async () => {
  const data = mkdtempSync(join(tmpdir(), 'janotate-forward-'))
  const s = await start(data, 0, true, resolve('dist'))
  const status = (host: string, origin?: string) =>
    new Promise<number>((ok, fail) => {
      httpGet(
        s.origin + '/health',
        { headers: { host, ...(origin && { origin }) } },
        (r) => {
          r.resume()
          ok(r.statusCode)
        },
      ).on('error', fail)
    })
  try {
    for (const host of [
      '127.0.0.1:65246',
      'localhost:32001',
      '[::1]:65535',
      '127.0.0.1',
    ]) {
      assert.equal(await status(host, 'http://' + host), 200)
      assert.equal(await status(host, 'http://127.0.0.1:11111'), 403)
    }
    for (const host of [
      '127.0.0.1:65536',
      'localhost.example:9000',
      'example.test:65246',
    ]) {
      assert.equal(await status(host), 403)
    }
  } finally {
    s.close()
    rmSync(data, { recursive: true, force: true })
  }
})
