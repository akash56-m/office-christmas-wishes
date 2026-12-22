// Reads the public folder once and answers from memory. Each file is compressed the first
// time someone asks for it, so a small server can start quickly.
// Only files found here can be requested, so nothing outside the folder is reachable.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8',
};

export function loadPages(dir, { publicUrl = '' } = {}) {
  const pages = new Map();
  for (const name of fs.readdirSync(dir)) {
    const ext = path.extname(name), type = TYPES[ext];
    if (!type) continue;
    let body = fs.readFileSync(path.join(dir, name));
    if (ext === '.html') {
      // Chat apps need full addresses to show a picture beside a shared link.
      const share = publicUrl ? `<meta property="og:url" content="${publicUrl}/"><meta property="og:image" content="${publicUrl}/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : '';
      body = Buffer.from(body.toString('utf8').replace('<!-- share -->', share));
    }
    pages.set(name === 'index.html' ? '/' : '/' + name, { type, body, squeeze: ext !== '.jpg', etag: `"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"` });
  }
  return pages;
}

const PACK = {
  br: body => zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }),
  gzip: body => zlib.gzipSync(body),
};

export function sendPage(req, res, page) {
  const accepts = req.headers['accept-encoding'] || '';
  const coding = page.squeeze ? Object.keys(PACK).find(c => new RegExp(`\\b${c}\\b`).test(accepts)) : undefined;
  const head = { 'Content-Type': page.type, 'Cache-Control': 'no-cache', ETag: page.etag, Vary: 'Accept-Encoding' };
  if ((req.headers['if-none-match'] || '').replace(/W\//g, '').split(/,\s*/).includes(page.etag)) { res.writeHead(304, head); return res.end(); }
  const body = coding ? page[coding] ??= PACK[coding](page.body) : page.body;
  if (coding) head['Content-Encoding'] = coding;
  res.writeHead(200, { ...head, 'Content-Length': body.length });
  res.end(req.method === 'HEAD' ? undefined : body);
}
