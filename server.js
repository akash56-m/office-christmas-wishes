import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './lib/app.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const { DATABASE_URL, RENDER, RENDER_EXTERNAL_URL, PORT, DATA_DIR } = process.env;
const hosted = Boolean(RENDER);
const port = Number(arg('port') || PORT || 2512);

if (hosted && !DATABASE_URL) {
  console.error('DATABASE_URL is missing. Without a database every wish would be lost when Render restarts this server, so it will not start.');
  process.exit(1);
}

const store = DATABASE_URL
  ? (await import('./lib/database-store.js')).openDatabaseStore(DATABASE_URL)
  : (await import('./lib/file-store.js')).openFileStore(path.resolve(ROOT, arg('data') || DATA_DIR || 'data'));

const { server, stop } = createApp({ store, hosted, publicUrl: RENDER_EXTERNAL_URL });

server.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. The page may already be running in another window.` : e.message);
  process.exit(1);
});
server.listen({ port, host: hosted ? '0.0.0.0' : undefined }, () => {
  console.log(`Christmas wishes is running on ${hosted ? `port ${port}` : `http://localhost:${port}`}, keeping wishes in a ${store.kind}.`);
  if (store.unreadable) console.log(`${store.unreadable} damaged line(s) were skipped. The original file was kept.`);
});
store.prepare().then(() => store.purge()).catch(e => console.error('The database is not ready yet. It will be tried again on the next request:', e.message));

for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => { stop().finally(() => process.exit(0)); });
