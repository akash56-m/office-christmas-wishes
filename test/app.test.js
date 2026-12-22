import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../lib/app.js';
import { openFileStore } from '../lib/file-store.js';

let n = 0;
const wish = (over = {}) => ({ name: 'Asha', department: 'Accounts', wish: 'Warm socks', ornament: 'bell', key: `test-key-${String(n++).padStart(12, '0')}`, ...over });

// Each server is closed when its test ends, even after a failed check.
const start = async (t, options = {}) => {
  const app = createApp({ store: openFileStore(fs.mkdtempSync(path.join(os.tmpdir(), 'wishes-'))), ...options });
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  t.after(() => app.stop());
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const send = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const list = async () => (await (await fetch(base + '/api/wishes')).json()).wishes;
  return { ...app, base, send, list };
};
// fetch() tidies addresses and headers before sending, so these requests are written by hand.
const raw = (base, method, url, headers, body) => new Promise((done, fail) => {
  const { hostname, port } = new URL(base);
  const r = http.request({ hostname, port, path: url, method, headers }, res => { let t = ''; res.on('data', d => { t += d; }); res.on('end', () => done({ status: res.statusCode, headers: res.headers, text: t })); });
  r.on('error', fail);
  r.end(body && JSON.stringify(body));
});

test('a wish is saved with every field, and everyone can read it', async t => {
  const a = await start(t), mine = wish({ name: ' Zoë  Rao ', department: 'R&D', wish: '<b>Blue</b> shoes,\nsize 8 🎁', ornament: 'star' });
  const r = await a.send('/api/wishes', mine);
  assert.equal(r.status, 201);
  const [w, ...rest] = await a.list();
  assert.equal(rest.length, 0);
  assert.deepEqual(w, await r.json());
  assert.deepEqual({ ...w, at: 0 }, { seq: 1, at: 0, name: 'Zoë  Rao', department: 'R&D', wish: '<b>Blue</b> shoes,\nsize 8 🎁', ornament: 'star' });
  assert.ok(Math.abs(Date.now() - Date.parse(w.at)) < 60000);
});

test('the key that can remove a wish is never shown to anyone', async t => {
  const a = await start(t), mine = wish();
  const heard = await fetch(a.base + '/api/events'), reader = heard.body.getReader(), text = new TextDecoder();
  await reader.read();
  const reply = await (await a.send('/api/wishes', mine)).text();
  const news = text.decode((await reader.read()).value), list = await (await fetch(a.base + '/api/wishes')).text();
  for (const shown of [reply, news, list]) { assert.match(shown, /Warm socks/); assert.ok(!shown.includes(mine.key)); }
  await reader.cancel();
});

test('bad wishes are refused with the field to fix', async t => {
  const a = await start(t);
  const bad = [[{ name: '  ' }, 'name'], [{ name: '\u200b\u202e' }, 'name'], [{ name: 'x'.repeat(61) }, 'name'], [{ name: { a: 1 } }, 'name'], [{ department: 'x'.repeat(61) }, 'department'],
    [{ wish: '' }, 'wish'], [{ wish: ' \n ' }, 'wish'], [{ wish: 'x' }, 'wish'], [{ wish: 'x'.repeat(501) }, 'wish'], [{ ornament: 'constructor' }, 'ornament'], [{ ornament: undefined }, 'ornament'], [{ key: 'short' }, undefined]];
  for (const [over, field] of bad) {
    const r = await a.send('/api/wishes', wish(over));
    assert.equal(r.status, 400, JSON.stringify(over).slice(0, 60));
    assert.equal((await r.json()).field, field);
  }
  assert.equal((await a.send('/api/wishes', wish({ wish: 'x'.repeat(20000) }))).status, 413);
  assert.equal((await raw(a.base, 'POST', '/api/wishes', { 'content-type': 'text/plain' }, wish())).status, 415);
  assert.equal((await raw(a.base, 'POST', '/api/wishes', { 'content-type': 'application/json' }, [1])).status, 400);
  assert.equal((await a.list()).length, 0);
  assert.equal((await a.send('/api/wishes', wish({ name: '👩‍🎄', wish: '🎁🎁🎁', department: '' }))).status, 201);
  assert.equal((await a.send('/api/wishes', wish({ wish: 'TV' }))).status, 201);
  assert.equal((await a.send('/api/wishes', wish({ name: 'न'.repeat(60), wish: '🎁'.repeat(500) }))).status, 201);
});

test('sending twice after a lost reply saves the wish once', async t => {
  const a = await start(t), mine = wish();
  await Promise.all([a.send('/api/wishes', mine), a.send('/api/wishes', mine)]);
  await a.send('/api/wishes', mine);
  assert.equal((await a.list()).length, 1);
});

test('words corrected after a lost reply replace the old ones, and a late old copy changes nothing', async t => {
  const a = await start(t), mine = wish({ wish: 'Shoes, size 6' });
  const first = await (await a.send('/api/wishes', mine)).json();
  const second = await (await a.send('/api/wishes', { ...mine, wish: 'Shoes, size 8', rev: 1 })).json();
  assert.deepEqual(second, { ...first, wish: 'Shoes, size 8' });
  await a.send('/api/wishes', { ...mine, rev: 0 });
  assert.deepEqual(await a.list(), [second]);
  await a.send('/api/wishes/remove', { key: mine.key });
  const heard = await fetch(a.base + '/api/events'), reader = heard.body.getReader();
  await reader.read();
  await a.send('/api/wishes', { ...mine, rev: 0 });
  await a.send('/api/wishes', wish({ name: 'Next' }));
  assert.match(new TextDecoder().decode((await reader.read()).value), /"name":"Next"/, 'nobody hears about the removed wish again');
  assert.deepEqual((await a.list()).map(w => w.name), ['Next']);
  await reader.cancel();
});

test('a page that opens while a wish is being saved shows that wish', async t => {
  const store = openFileStore(fs.mkdtempSync(path.join(os.tmpdir(), 'wishes-'))), list = store.list, pause = ms => new Promise(r => setTimeout(r, ms));
  store.list = async () => { const w = await list(); await pause(40); return w; };
  const a = await start(t, { store });
  for (let i = 0; i < 8; i++) {
    const sent = a.send('/api/wishes', wish({ name: `Sender ${i}` }));
    await pause(4 + i * 6);
    const reader = (await fetch(a.base + '/api/events')).body.getReader(), text = new TextDecoder();
    let seen = '';
    for (let next; !seen.includes(`Sender ${i}"`) && (next = await Promise.race([reader.read(), pause(500)]));) seen += text.decode(next.value);
    assert.ok(seen.includes(`Sender ${i}"`), `page ${i} missed it`);
    await reader.cancel();
    await sent;
  }
});

test('only the sender can remove a wish, and can bring it back', async t => {
  const a = await start(t), mine = wish(), other = wish({ name: 'Ravi' });
  await a.send('/api/wishes', mine);
  await a.send('/api/wishes', other);
  assert.equal((await a.send('/api/wishes/remove', { key: 'a-guess-that-is-wrong' })).status, 404);
  for (const key of [undefined, 1, '', { $ne: 1 }, "' OR 1=1 --"]) assert.equal((await a.send('/api/wishes/remove', { key })).status, 400);
  assert.equal((await a.send('/api/wishes/remove', { seq: 1 })).status, 400, 'the public number is not enough');
  assert.equal((await a.list()).length, 2);
  assert.equal((await a.send('/api/wishes/remove', { key: mine.key })).status, 200);
  assert.deepEqual((await a.list()).map(w => w.name), ['Ravi']);
  assert.equal((await a.send('/api/wishes/remove', { key: mine.key, undo: true })).status, 200);
  assert.deepEqual((await a.list()).map(w => w.name), ['Asha', 'Ravi']);
});

test('open pages hear about new and removed wishes straight away', async t => {
  const a = await start(t), mine = wish();
  const heard = await fetch(a.base + '/api/events'), reader = heard.body.getReader(), text = new TextDecoder();
  const next = async () => text.decode((await reader.read()).value);
  assert.match(await next(), /event: sync\ndata: {"wishes":\[\]}/);
  await a.send('/api/wishes', mine);
  assert.match(await next(), /event: wish\ndata: {"seq":1,.*"name":"Asha"/);
  await a.send('/api/wishes/remove', { key: mine.key });
  assert.match(await next(), /event: gone\ndata: {"seq":1}/);
  await reader.cancel();
});

test('one address that sends too much is stopped, others are not, and the list has a ceiling', async t => {
  const a = await start(t, { hosted: true, most: 152 }), from = ip => ({ 'cf-connecting-ip': ip });
  for (let i = 0; i < 15; i++) await Promise.all(Array.from({ length: 10 }, () => a.send('/api/wishes', wish(), from('203.0.113.5'))));
  assert.equal((await a.send('/api/wishes', wish(), from('203.0.113.5'))).status, 429);
  assert.equal((await a.send('/api/wishes', wish(), from('203.0.113.9'))).status, 201);
  assert.equal((await a.send('/api/wishes', wish(), from('203.0.113.9'))).status, 201);
  assert.equal((await a.send('/api/wishes', wish(), from('203.0.113.9'))).status, 403);
  assert.equal((await a.list()).length, 152);
});

test('a database that is still waking gives a clear, retryable answer', async t => {
  const store = openFileStore(fs.mkdtempSync(path.join(os.tmpdir(), 'wishes-')));
  store.add = async () => { throw Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET', temporary: true }); };
  const a = await start(t, { store }), log = console.error;
  console.error = () => {};
  const r = await a.send('/api/wishes', wish());
  console.error = log;
  assert.equal(r.status, 503);
  assert.equal(r.headers.get('retry-after'), '3');
});

test('pages are compressed, cached by version, and nothing else is reachable', async t => {
  const a = await start(t, { hosted: true, publicUrl: 'https://wishes.example' });
  const br = await raw(a.base, 'GET', '/', { 'accept-encoding': 'gzip, br', 'x-forwarded-proto': 'https' });
  assert.equal(br.headers['content-encoding'], 'br');
  assert.match(br.headers['content-security-policy'], /default-src 'none'/);
  assert.match(br.headers['strict-transport-security'], /max-age/);
  assert.equal((await raw(a.base, 'GET', '/', { 'if-none-match': `W/${br.headers.etag}` })).status, 304);
  assert.match((await raw(a.base, 'GET', '/', {})).text, /og:image" content="https:\/\/wishes\.example\/share\.jpg"/);
  assert.equal((await raw(a.base, 'HEAD', '/style.css', {})).status, 200);
  for (const u of ['/..%2fserver.js', '/../server.js', '/%2e%2e/data/wishes.jsonl', '/..%5cserver.js', '/package.json', '/lib/app.js', '//evil.example/x', '/admin', '/admin.html', '/api/admin/wishes', '/api/wishes.xlsx']) assert.equal((await raw(a.base, 'GET', u, {})).status, 404, u);
  assert.equal((await raw(a.base, 'POST', '/', {})).status, 405);
  assert.deepEqual(JSON.parse((await raw(a.base, 'GET', '/healthz', {})).text), { ok: true, storage: 'file' });
});
