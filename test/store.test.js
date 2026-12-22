// The same checks for both kinds of storage. The database ones run only when
// TEST_DATABASE_URL is set; they use a schema of their own and remove it afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { openFileStore } from '../lib/file-store.js';
import { openDatabaseStore } from '../lib/database-store.js';

const f = (over = {}) => ({ name: 'Asha', department: 'Accounts', wish: 'Warm socks', ornament: 'bell', ...over });
let n = 0;
const key = () => `test-key-${String(n++).padStart(12, '0')}`;

const suite = (label, make, skip) => test(label, { skip }, async t => {
  const { open, clean } = await make();
  let s = open();
  const count = async () => (await s.list()).length;
  await s.prepare();

  await t.test('starts empty', async () => assert.deepEqual(await s.list(), []));
  await t.test('keeps text exactly, in order', async () => {
    const odd = `गरम चाय ☕ "quotes" 'single' \\ back\nsecond line; DROP TABLE wishes; -- $1 %s`;
    const a = await s.add(f({ wish: odd, department: '' }), key()), b = await s.add(f({ name: 'Zoë', ornament: 'star' }), key());
    const list = await s.list();
    assert.deepEqual(list, [a, b]);
    assert.equal(list[0].wish, odd);
    assert.equal(list[0].department, '');
    assert.ok(b.seq > a.seq && Number.isInteger(b.seq));
    assert.ok(Math.abs(Date.now() - Date.parse(list[0].at)) < 60000);
    assert.deepEqual(Object.keys(list[0]).sort(), ['at', 'department', 'name', 'ornament', 'seq', 'wish'], 'the key is not in the list');
  });
  await t.test('the same key is saved once, even when sent together', async () => {
    const k = key(), before = await count();
    const saved = await Promise.all([1, 2, 3, 4].map(() => s.add(f(), k)));
    assert.equal(new Set(saved.map(w => w.seq)).size, 1);
    assert.equal(await count(), before + 1);
  });
  await t.test('corrected words replace the old ones, in whatever order they arrive', async () => {
    const k = key(), a = await s.add(f({ wish: 'size 6' }), k), before = await count();
    const b = await s.add(f({ wish: 'size 8', department: 'IT', ornament: 'star' }), k, 1);
    assert.deepEqual(b, { ...a, wish: 'size 8', department: 'IT', ornament: 'star' });
    assert.deepEqual(await s.add(f({ wish: 'size 6' }), k, 0), b, 'a late old copy changes nothing');
    assert.deepEqual((await s.list()).at(-1), b);
    assert.equal(await count(), before);
    await s.setDeleted(k, true);
    assert.equal((await s.add(f({ wish: 'size 8' }), k, 1)).gone, true, 'and does not bring back a removed wish');
    assert.equal(await count(), before - 1);
  });
  await t.test('many at once are all kept', async () => {
    const before = await count();
    const saved = await Promise.all(Array.from({ length: 60 }, (_, i) => s.add(f({ wish: `wish ${i}` }), key())));
    assert.equal(await count(), before + 60);
    assert.equal(new Set(saved.map(w => w.seq)).size, 60);
  });
  await t.test('remove, undo, and unknown keys', async () => {
    const k = key(), w = await s.add(f(), k), before = await count();
    assert.deepEqual(await s.setDeleted(k, true), w);
    assert.equal(await count(), before - 1);
    await s.purge();
    assert.deepEqual(await s.setDeleted(k, false), w, 'it can be brought back within the hour');
    assert.equal(await count(), before);
    for (const other of ['nope', "' OR 1=1", String(w.seq)]) assert.equal(await s.setDeleted(other, true), null);
    assert.equal(await count(), before);
  });
  await t.test('wishes survive a restart', async () => {
    const before = await s.list();
    await s.close();
    s = open();
    assert.deepEqual(await s.list(), before);
    assert.ok((await s.add(f(), key())).seq > before.at(-1).seq);
  });
  await s.close();
  await clean();
});

suite('file storage', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wishes-'));
  return { open: () => openFileStore(dir), clean: () => fs.rmSync(dir, { recursive: true }) };
});

const url = process.env.TEST_DATABASE_URL;
suite('database storage', async () => {
  const pg = (await import('pg')).default, schema = `test_${randomBytes(6).toString('hex')}`;
  const owner = async sql => { const c = new pg.Client({ connectionString: url }); await c.connect(); await c.query(sql); await c.end(); };
  await owner(`CREATE SCHEMA ${schema}`);
  const own = new URL(url);
  own.searchParams.set('options', `-c search_path=${schema}`);
  return { open: () => openDatabaseStore(own.href), clean: () => owner(`DROP SCHEMA ${schema} CASCADE`) };
}, !url && 'TEST_DATABASE_URL is not set');

test('a half-written last line in the file does not lose the others', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wishes-'));
  await openFileStore(dir).add(f(), key());
  fs.appendFileSync(path.join(dir, 'wishes.jsonl'), '{"op":"add","wish":{"id":"zz');
  const s = openFileStore(dir);
  assert.equal((await s.list()).length, 1);
  assert.equal(s.unreadable, 1);
  assert.ok(fs.readdirSync(dir).some(x => x.includes('damaged')));
  fs.rmSync(dir, { recursive: true });
});

test('an unreachable database is reported as temporary, and nothing crashes', async () => {
  const s = openDatabaseStore('postgresql://nobody:x@127.0.0.1:1/none');
  await assert.rejects(s.list(), e => e.temporary === true);
  await s.close();
});
