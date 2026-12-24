const test = require('node:test'), assert = require('node:assert'), { spawn } = require('child_process');
const WebSocket = require('ws');
const url = 'http://localhost:3999';
test('contract and 50-client fan-out', async t => {
  const p = spawn('node', ['server.js'], { env: { ...process.env, PORT: 3999, DB_PATH: ':memory:', BALL_MS: 500, GROQ_API_KEY: '' } });
  t.after(() => p.kill());
  await new Promise(r => p.stdout.once('data', r));
  const post = (path, body, token) => fetch(url + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  assert.deepEqual(await (await fetch(url + '/api/health')).json(), { status: 'ok' });
  const { token } = await (await post('/api/auth/signup', { email: 'a@b.co', password: 'secret1', name: 'A' })).json();
  assert.equal((await post('/api/matches/demo/simulate', {}, token)).status, 403);
  const got = await Promise.all(Array.from({ length: 50 }, () => new Promise(res => {
    const ws = new WebSocket('ws://localhost:3999/ws?matchId=demo&since=0'), seqs = [];
    ws.on('message', d => { const m = JSON.parse(d); if (m.type === 'ball') seqs.push(m.seq); if (seqs.length === 3) { ws.close(); res(seqs); } });
  })));
  for (const s of got) assert.deepEqual(s, [1, 2, 3]);
});

test('a fan cannot predict the same over twice', async t => {
  const p = spawn('node', ['server.js'], { env: { ...process.env, PORT: 3998, DB_PATH: ':memory:', BALL_MS: 600000, GROQ_API_KEY: '' } });
  t.after(() => p.kill());
  await new Promise(r => p.stdout.once('data', r));
  const base = 'http://localhost:3998';
  const post = (path, body, token) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const { token } = await (await post('/api/auth/signup', { email: 'p@q.co', password: 'secret1', name: 'P' })).json();
  const bet = { innings: 1, over: 1, bucket: '6-10' };
  assert.equal((await post('/api/matches/demo/predictions', bet, token)).status, 201);
  assert.equal((await post('/api/matches/demo/predictions', bet, token)).status, 409);
});
