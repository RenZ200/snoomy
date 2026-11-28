import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PKM_KC_2027 } from '../roadmap.js';

test('Road to PIMNAS: Moreno only, template, validation, done toggle', async () => {
 const temp = mkdtempSync(join(tmpdir(), 'snoomy-roadmap-'));
 const port = '31988', base = `http://127.0.0.1:${port}/api`;
 const child = spawn(process.execPath, ['server.js'], { env: { ...process.env, DATABASE_URL: '', NODE_ENV: 'test', VERCEL: '', PORT: port, DB_PATH: join(temp, 't.sqlite'), MORENO_PIN: '1234', CAHYA_PIN: '5678', COOKIE_SECURE: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
 const request = async (path, method = 'GET', body, cookie) => { const r = await fetch(base + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }; };
 try {
  await new Promise((resolve, reject) => { const t = setTimeout(() => reject(Error('Server timeout')), 30000); child.once('exit', c => reject(Error('exit ' + c))); child.stdout.on('data', d => { if (String(d).includes('siap')) { clearTimeout(t); resolve(); } }); });
  assert.equal((await request('/roadmap')).status, 401);
  const moreno = (await request('/login', 'POST', { user: 'Moreno', pin: '1234' })).cookie;
  const cahya = (await request('/login', 'POST', { user: 'Cahya', pin: '5678' })).cookie;
  assert.equal((await request('/roadmap/template', 'POST', { name: 'lain' }, moreno)).status, 400);
  const seeded = await request('/roadmap/template', 'POST', { name: 'pkm-kc-2027' }, moreno);
  assert.equal(seeded.status, 201); assert.equal(seeded.body.added, PKM_KC_2027.length);
  assert.equal((await request('/roadmap/template', 'POST', { name: 'pkm-kc-2027' }, moreno)).status, 409);
  let list = (await request('/roadmap', 'GET', undefined, moreno)).body;
  assert.equal(list.length, PKM_KC_2027.length);
  assert.deepEqual(list.map(i => i.date), [...list.map(i => i.date)].sort());
  assert.ok(list.every(i => i.owner === 'Moreno' && i.confirmed === 0 && i.done === 0));
  const first = list[0];
  // Cahya can't see, add to, change or delete the plan.
  assert.equal((await request('/roadmap', 'GET', undefined, cahya)).status, 403);
  assert.equal((await request('/roadmap', 'POST', { title: 'Rapat', date: '2026-12-01' }, cahya)).status, 403);
  assert.equal((await request('/roadmap/template', 'POST', { name: 'pkm-kc-2027' }, cahya)).status, 403);
  assert.equal((await request('/roadmap/' + first.id, 'PUT', { done: 1 }, cahya)).status, 403);
  assert.equal((await request('/roadmap/' + first.id, 'DELETE', {}, cahya)).status, 403);
  assert.equal((await request('/roadmap/' + first.id, 'PUT', { date: '2027-02-30' }, moreno)).status, 400);
  assert.equal((await request('/roadmap/' + first.id, 'PUT', { time: '25:00' }, moreno)).status, 400);
  assert.equal((await request('/roadmap/' + first.id, 'PUT', { done: 1, confirmed: 1 }, moreno)).status, 200);
  const own = await request('/roadmap', 'POST', { title: 'Rapat tim', date: '2026-12-01', time: '19:30' }, moreno);
  assert.equal(own.status, 201);
  assert.equal((await request('/roadmap', 'POST', { title: '', date: '2026-12-01' }, moreno)).status, 400);
  list = (await request('/roadmap', 'GET', undefined, moreno)).body;
  assert.equal(list[0].title, 'Rapat tim');
  const updated = list.find(i => i.id === first.id);
  assert.equal(updated.done, 1); assert.equal(updated.confirmed, 1); assert.equal(updated.title, first.title);
  assert.equal((await request('/roadmap/' + own.body.id, 'DELETE', {}, moreno)).status, 200);
  assert.equal((await request('/roadmap/999999', 'PUT', { done: 1 }, moreno)).status, 404);
 } finally {
  if (child.exitCode === null) await new Promise(r => { child.once('exit', r); child.kill(); });
  rmSync(temp, { recursive: true, force: true });
 }
});
