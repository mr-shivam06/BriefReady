'use strict';
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');

const SERVER = path.join(__dirname, '..', 'BriefReady_Server.js');
const OK = 'https://allowed.example';
const PORT = 41000 + (process.pid % 1000);
const apps = [];
let fake;

async function start(port, env) {
  const child = spawn(process.execPath, [SERVER], { env: Object.assign({}, process.env, { PORT: String(port), CORS_ORIGIN: OK, LLM_PROVIDER: 'rules-preview' }, env), stdio: 'ignore' });
  apps.push(child);
  const url = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 100; i++) {
    try { await fetch(url + '/api/health'); return url; } catch (e) { await new Promise(r => setTimeout(r, 50)); }
  }
  throw new Error('server did not start on port ' + port);
}
const call = (url, route, origin, method = 'POST', body = { requestText: 'I want a website.' }) => fetch(url + route, {
  method, headers: { Origin: origin, 'Content-Type': 'application/json' },
  body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
});
async function check(res, status, allowed, label) {
  await res.arrayBuffer();
  assert.strictEqual(res.status, status, label + ' status');
  assert.strictEqual(res.headers.get('access-control-allow-origin'), allowed, label + ' CORS header');
  assert.strictEqual(res.headers.get('x-content-type-options'), 'nosniff', label + ' security header');
}

test.before(async () => {
  fake = http.createServer((req, res) => { req.resume(); res.writeHead(500); res.end(); });
  await new Promise(r => fake.listen(0, '127.0.0.1', r));
});
test.after(() => { apps.forEach(a => a.kill()); fake.closeAllConnections(); fake.close(); });

test('CORS headers on success, errors and preflight', async () => {
  const url = await start(PORT, { RATE_LIMIT_PER_MIN: '3' });
  for (const [origin, allowed] of [[OK, OK], ['https://evil.example', null]]) {
    await check(await call(url, '/api/analyze', origin, 'OPTIONS'), 204, allowed, 'preflight ' + origin);
    await check(await call(url, '/api/health', origin, 'GET'), 200, allowed, 'health ' + origin);
    await check(await call(url, '/api/analyze', origin, 'GET'), 405, allowed, '405 ' + origin);
    await check(await call(url, '/api/nope', origin, 'GET'), 404, allowed, '404 ' + origin);
  }
  await check(await call(url, '/api/analyze', OK), 200, OK, 'success');
  await check(await call(url, '/api/analyze', OK, 'POST', { requestText: '' }), 400, OK, 'empty input');
  await check(await call(url, '/api/analyze', OK, 'POST', '{'), 400, OK, 'bad JSON');
  await check(await call(url, '/api/analyze', OK), 429, OK, 'rate limit');
  await check(await call(url, '/api/analyze', 'https://evil.example'), 429, null, 'disallowed POST');
});

test('CORS header on AI provider failure', async () => {
  const url = await start(PORT + 1, { LLM_PROVIDER: 'anthropic', LLM_API_KEY: 'test', LLM_BASE_URL: 'http://127.0.0.1:' + fake.address().port });
  await check(await call(url, '/api/analyze', OK), 502, OK, 'provider error');
});