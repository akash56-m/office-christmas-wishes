// Keeps wishes in a text file, one JSON entry per line. Used when the page runs on a PC.
// New lines are only ever added, so a power cut can damage at most the line being written.
import fs from 'node:fs';
import path from 'node:path';

const HOUR = 3600e3;
const line = o => JSON.stringify(o) + '\n';
// The key is left out on purpose: whoever holds it can remove the wish.
const shape = ({ seq, at, name, department, wish, ornament }) => ({ seq, at, name, department, wish, ornament });

export function openFileStore(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'wishes.jsonl');

  const all = new Map();
  let seq = 0, unreadable = 0;
  for (const text of (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '').split('\n')) {
    if (!text.trim()) continue;
    try {
      const e = JSON.parse(text);
      if (e.op === 'add') { all.set(e.wish.key, e.wish); seq = Math.max(seq, e.wish.seq); }
      else if (e.op === 'seq') seq = Math.max(seq, e.seq);
      else if (all.has(e.key)) all.get(e.key).deletedAt = e.deletedAt;
    } catch { unreadable++; }
  }
  if (unreadable) fs.copyFileSync(file, `${file}.damaged-${Date.now()}`);

  const append = o => {
    const fd = fs.openSync(file, 'a');
    try { fs.writeSync(fd, line(o)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  };
  const rewrite = () => {
    fs.writeFileSync(file + '.tmp', line({ op: 'seq', seq }) + [...all.values()].map(wish => line({ op: 'add', wish })).join(''), { mode: 0o600 });
    fs.renameSync(file + '.tmp', file);
  };
  const purge = () => {
    const old = [...all.values()].filter(w => w.deletedAt && Date.now() - w.deletedAt > HOUR);
    old.forEach(w => all.delete(w.key));
    if (old.length) rewrite();
  };
  rewrite();
  purge();

  return {
    kind: 'file',
    unreadable,
    prepare: async () => {},
    list: async () => [...all.values()].filter(w => !w.deletedAt).map(shape),
    // The same key again is a retry and changes nothing, unless `rev` is higher: then the words were corrected.
    async add({ name, department, wish, ornament }, key, rev = 0) {
      const old = all.get(key);
      if (old && (old.rev || 0) >= rev) return old.deletedAt ? { ...shape(old), gone: true } : shape(old);
      const w = { key, rev, seq: old?.seq ?? ++seq, at: old?.at ?? new Date().toISOString(), name, department, wish, ornament };
      append({ op: 'add', wish: w });
      all.set(key, w);
      return shape(w);
    },
    async setDeleted(key, deleted) {
      const w = all.get(key);
      if (!w) return null;
      const deletedAt = deleted ? w.deletedAt || Date.now() : null;
      append({ op: 'mark', key, deletedAt });
      w.deletedAt = deletedAt;
      return shape(w);
    },
    purge: async () => purge(),
    close: async () => {},
  };
}
