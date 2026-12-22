// Keeps wishes in a Postgres database. Used on Render, where a server's own files are
// erased each time it restarts. Same functions as file-store.js.
import pg from 'pg';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS wishes (
    key text PRIMARY KEY,
    seq bigint GENERATED ALWAYS AS IDENTITY,
    at timestamptz NOT NULL DEFAULT now(),
    name text NOT NULL,
    department text NOT NULL,
    wish text NOT NULL,
    ornament text NOT NULL,
    deleted_at timestamptz
  )`;

// The key is left out on purpose: whoever holds it can remove the wish.
const COLUMNS = 'seq, at, name, department, wish, ornament';
const shape = r => ({ seq: Number(r.seq), at: r.at.toISOString(), name: r.name, department: r.department, wish: r.wish, ornament: r.ornament });

// Postgres codes: 08 connection, 53 out of resources, 57 shutting down or starting up.
const isTemporary = e => /^(08|53|57)/.test(e.code || '')
  || ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EPIPE', 'ENOTFOUND', 'EAI_AGAIN'].includes(e.code)
  || /timeout|terminated|Connection ended/i.test(e.message);

export function openDatabaseStore(connectionString) {
  const pool = new pg.Pool({
    connectionString, max: 5, connectionTimeoutMillis: 8000, idleTimeoutMillis: 60000,
    statement_timeout: 8000, query_timeout: 10000, keepAlive: true,
  });
  pool.on('error', e => console.error('Database connection dropped:', e.message));

  let prepared = null;
  const prepare = () => (prepared ??= pool.query(SCHEMA).catch(e => { prepared = null; throw e; }));

  // Every statement here can safely run twice, so one dropped connection is simply tried again.
  const run = async (text, values) => {
    for (let attempt = 1; ; attempt++) {
      try { await prepare(); return (await pool.query(text, values)).rows; } catch (e) {
        e.temporary = isTemporary(e);
        if (!e.temporary || attempt === 2) throw e;
      }
    }
  };

  return {
    kind: 'database',
    prepare,
    list: async () => (await run(`SELECT ${COLUMNS} FROM wishes WHERE deleted_at IS NULL ORDER BY seq`)).map(shape),
    // `key` is made by the sender's page, so a retry after a dropped connection is not saved twice.
    async add(f, key) {
      const [fresh] = await run(`INSERT INTO wishes (key, name, department, wish, ornament) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (key) DO NOTHING RETURNING ${COLUMNS}`,
        [key, f.name, f.department, f.wish, f.ornament]);
      return shape(fresh || (await run(`SELECT ${COLUMNS} FROM wishes WHERE key = $1`, [key]))[0]);
    },
    // Returns the wish, or null when no wish has this key.
    async setDeleted(key, deleted) {
      const [w] = await run(`UPDATE wishes SET deleted_at = ${deleted ? 'coalesce(deleted_at, now())' : 'NULL'} WHERE key = $1 RETURNING ${COLUMNS}`, [key]);
      return w ? shape(w) : null;
    },
    // Removed wishes can be brought back for an hour, then they are erased.
    purge: () => run("DELETE FROM wishes WHERE deleted_at < now() - interval '1 hour'"),
    close: () => pool.end(),
  };
}
