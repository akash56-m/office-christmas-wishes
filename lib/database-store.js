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
  );
  ALTER TABLE wishes ADD COLUMN IF NOT EXISTS rev int NOT NULL DEFAULT 0`;

// The key is left out on purpose: whoever holds it can remove the wish.
const COLUMNS = 'seq, at, name, department, wish, ornament';
const shape = r => ({ seq: Number(r.seq), at: r.at.toISOString(), name: r.name, department: r.department, wish: r.wish, ornament: r.ornament });

// Postgres codes: 08 connection, 53 out of resources, 57 shutting down or starting up.
const isTemporary = e => /^(08|53|57)/.test(e.code || '')
  || ['ECONNREFUSED', 'ECONNRESET', 'ECONNABORTED', 'EHOSTUNREACH', 'ENETUNREACH', 'ETIMEDOUT', 'EPIPE', 'ENOTFOUND', 'EAI_AGAIN'].includes(e.code)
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
    // `key` is made by the sender's page, so a retry after a lost reply is not saved twice. `rev` is
    // higher when the sender changed the words in between: the newest words win, whatever order they arrive in.
    async add(f, key, rev = 0) {
      const [saved] = await run(`INSERT INTO wishes (key, rev, name, department, wish, ornament) VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (key) DO UPDATE SET rev = excluded.rev, name = excluded.name, department = excluded.department, wish = excluded.wish, ornament = excluded.ornament, deleted_at = NULL
        WHERE wishes.rev < excluded.rev RETURNING ${COLUMNS}`, [key, rev, f.name, f.department, f.wish, f.ornament]);
      if (saved) return shape(saved);
      const [old] = await run(`SELECT ${COLUMNS}, deleted_at FROM wishes WHERE key = $1`, [key]);
      return old.deleted_at ? { ...shape(old), gone: true } : shape(old);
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
