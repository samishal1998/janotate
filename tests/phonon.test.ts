import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  setProjectVoice,
  voiceStatus,
} from '../packages/server/src/voice-settings.ts'
import { createElevenLabsService } from '../packages/server/src/elevenlabs.ts'
test('Phonon selection and streaming require the English 40M checkpoint', async () => {
  let model = 'gradium/phonon-31m-en'
  const requests = []
  const fixture = createServer(async (req, res) => {
    if (req.url === '/v1/models')
      return res.end(
        JSON.stringify({ data: [{ id: model, owned_by: 'gradium' }] }),
      )
    assert.equal(req.url, '/v1/audio/speech')
    let body = ''
    for await (const part of req) body += part
    requests.push(JSON.parse(body))
    res.writeHead(200, { 'content-type': 'audio/mpeg' })
    res.end('fixture')
  })
  fixture.listen(0, '127.0.0.1')
  await once(fixture, 'listening')
  const previous = process.env.JANOTATE_PHONON_PORT
  process.env.JANOTATE_PHONON_PORT = String(fixture.address().port)
  const data = mkdtempSync(join(tmpdir(), 'janotate-phonon-'))
  const service = createElevenLabsService()
  try {
    await assert.rejects(setProjectVoice(data, 'phonon'), /Gradium/)
    model = 'gradium/phonon-40m-en'
    await setProjectVoice(data, 'phonon')
    assert.equal((await voiceStatus(data)).available, true)
    const speak = () =>
      service.synthesize(
        'phonon',
        'First sentence.\nNext line.',
        new AbortController().signal,
      )
    assert.equal(await (await speak()).text(), 'fixture')
    assert.deepEqual(requests, [
      {
        model,
        input: 'First sentence.\nNext line.',
        voice: 'default',
        response_format: 'mp3',
      },
    ])
    model = 'gradium/phonon-31m-en'
    assert.equal((await voiceStatus(data)).available, false)
    await assert.rejects(speak(), /Gradium/)
    assert.equal(requests.length, 1)
  } finally {
    service.close()
    fixture.close()
    fixture.closeAllConnections()
    rmSync(data, { recursive: true })
    if (previous === undefined) delete process.env.JANOTATE_PHONON_PORT
    else process.env.JANOTATE_PHONON_PORT = previous
  }
})
