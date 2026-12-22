import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPages, sendPage } from './pages.js';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const ORNAMENTS = ['bauble', 'star', 'cane', 'bell', 'ginger', 'flake'];
const MINUTE = 60e3;

class Problem extends Error {
  constructor(status, message, field) { super(message); this.status = status; this.field = field; }
}

const length = s => [...s].length;
const clean = (v, multiline) => {
  if (typeof v !== 'string') return '';
  // Control characters, and the invisible marks that can flip or hide text in the list.
  return v.toWellFormed().replace(/\r\n?/g, '\n')
    .replace(multiline ? /[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g : /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ')
    .replace(/[\u202a-\u202e\u2066-\u2069\ufeff]/g, '').trim();
};
// Letters, digits, symbols or emoji: something a person can actually see.
const visible = s => /[\p{L}\p{N}\p{P}\p{S}]/u.test(s);

export function createApp({ store, hosted = false, publicUrl = '', most = 2000 }) {
  const files = hosted ? loadPages(PUBLIC, { publicUrl }) : null;
  const watchers = new Set(), hits = new Map();

  /* ---------- Limits, so one device cannot flood the list ---------- */

  // On Render every request arrives through a proxy, which reports the visitor's real address.
  const visitor = req => (hosted && (req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for']?.split(',')[0].trim())) || req.socket.remoteAddress || '';
  const limit = (what, req, max, message) => {
    const key = `${what}:${visitor(req)}`, recent = (hits.get(key) || []).filter(t => Date.now() - t < 10 * MINUTE);
    if (recent.length >= max) throw new Problem(429, message);
    hits.set(key, [...recent, Date.now()]);
  };

  const heartbeat = setInterval(() => {
    for (const res of watchers) res.write(': still here\n\n');
    for (const [k, v] of hits) if (Date.now() - v.at(-1) > 10 * MINUTE) hits.delete(k);
  }, 25000);
  const purge = setInterval(() => store.purge().catch(e => console.error('Could not erase removed wishes:', e.message)), 30 * MINUTE);

  /* ---------- The list everyone sees ---------- */

  let cached = null, cachedAt = 0, version = 0, loading = null;
  const everyWish = async () => {
    if (cached && Date.now() - cachedAt < 10000) return cached;
    if (loading) return loading;
    const v = version, load = store.list();
    loading = load;
    try {
      const wishes = await load;
      if (v === version) { cached = wishes; cachedAt = Date.now(); }
      return wishes;
    } finally { if (loading === load) loading = null; }
  };
  const changed = (event, data) => {
    cached = loading = null; version++;
    for (const res of watchers) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  /* ---------- Requests and replies ---------- */

  const json = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  const readJson = async req => {
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) throw new Problem(415, 'Send JSON.');
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > 16384) throw new Problem(413, 'That is too long to send.');
      chunks.push(c);
    }
    try {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (body && typeof body === 'object' && !Array.isArray(body)) return body;
    } catch { /* handled below */ }
    throw new Problem(400, 'That request could not be read.');
  };
  const keyOf = b => {
    if (typeof b.key !== 'string' || !/^[\w-]{16,64}$/.test(b.key)) throw new Problem(400, 'Reload the page and try again.');
    return b.key;
  };

  const routes = {
    'GET /api/wishes': async (req, res) => json(res, 200, { wishes: await everyWish() }),

    'GET /api/events': async (req, res) => {
      if (watchers.size >= 600) throw new Problem(503, 'Too many screens are connected.');
      let wishes, v;
      // Read again if a wish came in meanwhile: this page is not on the live list yet and would miss it.
      do { v = version; wishes = await everyWish(); } while (v !== version);
      if (res.destroyed) return;
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
      res.write(`retry: 4000\nevent: sync\ndata: ${JSON.stringify({ wishes })}\n\n`);
      watchers.add(res);
      res.on('close', () => watchers.delete(res));
    },

    'POST /api/wishes': async (req, res) => {
      const b = await readJson(req);
      const name = clean(b.name), department = clean(b.department), wish = clean(b.wish, true);
      if (!visible(name)) throw new Problem(400, 'Enter your name so people know whose wish this is.', 'name');
      if (length(name) > 60) throw new Problem(400, 'Shorten your name to 60 characters or fewer.', 'name');
      if (length(department) > 60) throw new Problem(400, 'Shorten the department to 60 characters or fewer.', 'department');
      if (length(wish) < 2 || !visible(wish)) throw new Problem(400, 'Write your wish. A few words is enough.', 'wish');
      if (length(wish) > 500) throw new Problem(400, 'Shorten your wish to 500 characters or fewer.', 'wish');
      if (!ORNAMENTS.includes(b.ornament)) throw new Problem(400, 'Pick an ornament.', 'ornament');
      const key = keyOf(b), rev = Number.isInteger(b.rev) ? Math.min(Math.max(b.rev, 0), 1000) : 0;
      if ((await everyWish()).length >= most) throw new Problem(403, 'The wish list is full, so no more wishes can be added.');
      // Generous, because a whole office usually shares one internet address.
      limit('send', req, 150, 'Too many wishes are arriving at once. Wait a few minutes, then press Send again.');
      const saved = await store.add({ name, department, wish, ornament: b.ornament }, key, rev);
      // A late copy of a wish that was removed since is not news.
      if (!saved.gone) changed('wish', saved);
      json(res, 201, saved);
    },

    // Only the browser that sent a wish knows its key, so only that browser can remove it.
    'POST /api/wishes/remove': async (req, res) => {
      const b = await readJson(req), key = keyOf(b), undo = b.undo === true;
      limit('remove', req, 100, 'Too many changes at once. Wait a few minutes, then try again.');
      const w = await store.setDeleted(key, !undo);
      if (!w) throw new Problem(404, 'That wish is no longer there.');
      if (undo) changed('wish', w); else changed('gone', { seq: w.seq });
      json(res, 200, w);
    },
  };

  const server = http.createServer(async (req, res) => {
    for (const [k, v] of Object.entries({
      'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow',
      'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    })) res.setHeader(k, v);
    if (hosted && req.headers['x-forwarded-proto']?.split(',')[0] === 'https') res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      let url;
      try { url = new URL(req.url, 'http://x'); } catch { throw new Problem(400, 'Bad address.'); }
      const { pathname } = url;
      // Says only that the server is up. A database restart should not make Render restart this too.
      if (pathname === '/healthz') return json(res, 200, { ok: true, storage: store.kind });
      if (!pathname.startsWith('/api/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') throw new Problem(405, 'Not allowed.');
        const page = (files || loadPages(PUBLIC)).get(pathname);
        if (!page) throw new Problem(404, 'There is nothing at this address.');
        return sendPage(req, res, page);
      }
      const route = routes[`${req.method} ${pathname}`];
      if (!route) throw new Problem(404, 'There is nothing at this address.');
      await route(req, res);
    } catch (e) {
      const known = e instanceof Problem;
      // The visitor left while still sending. A reset from the database looks the same, but by then the request is complete.
      if (!known && e.code === 'ECONNRESET' && !req.complete) return;
      if (!known) console.error(new Date().toISOString(), req.method, req.url.split('?')[0], e.code || '', e.message);
      if (res.headersSent) return res.destroy();
      if (e.status === 413) res.setHeader('Connection', 'close');
      if (e.temporary) { res.setHeader('Retry-After', '3'); return json(res, 503, { error: 'The wish list is waking up. Try again in a moment.' }); }
      json(res, known ? e.status : 500, { error: known ? e.message : 'Something went wrong on the server. Try again in a moment.', field: e.field });
    }
  });
  // Longer than the proxy keeps its own connections open, so it never reuses one that just closed.
  server.keepAliveTimeout = 120000;
  server.headersTimeout = 125000;
  server.requestTimeout = 30000;

  let stopping;
  const stop = () => (stopping ??= (async () => {
    clearInterval(heartbeat); clearInterval(purge);
    for (const res of watchers) res.end();
    watchers.clear();
    // Let requests that are being answered finish, but do not wait for them for ever.
    const force = setTimeout(() => server.closeAllConnections(), 5000);
    await new Promise(done => { server.close(done); server.closeIdleConnections(); });
    clearTimeout(force);
    await store.close();
  })());
  return { server, store, stop };
}
