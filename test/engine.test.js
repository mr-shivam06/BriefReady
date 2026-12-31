'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawn } = require('node:child_process');

test('engine selection', async t => {
  const port = 18391;
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'BriefReady_Server.js')], { env: { ...process.env, PORT: String(port), LLM_PROVIDER: 'rules-preview' } });
  t.after(() => child.kill());
  await new Promise(r => child.stdout.once('data', r));
  const post = async body => {
    const r = await fetch('http://localhost:' + port + '/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return [r.status, await r.json()];
  };
  const requestText = 'I need a website.';
  assert.strictEqual((await post({ requestText, engine: 'rules' }))[1].engine, 'rules-preview');
  assert.strictEqual((await post({ requestText, engine: 'ai' }))[1].error.code, 'AI_UNAVAILABLE');
  assert.strictEqual((await post({ requestText, engine: 'gpt' }))[0], 400);
  for (const f of ['jspdf.umd.min.js', 'DejaVuSans.ttf']) assert.strictEqual((await fetch('http://localhost:' + port + '/vendor/' + f)).status, 200);
});
