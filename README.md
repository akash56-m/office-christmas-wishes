# Christmas wish page for an office

An animated Christmas page for an office of about 100 people. Each person writes what they personally want for Christmas, and colleagues can look up what someone would love and give it to them.

Anyone who has the link can write a wish, search all wishes by name, department or wish text, and read them. There is no sign-in, no password and no admin page.

The link to the live page is left out on purpose, because anyone who has it can read the wishes.

## Try it on a PC

You need Node.js 20 or newer. In the project folder, run:

```sh
npm ci
npm start
```

Then open http://localhost:2512 in a browser. Press Ctrl+C in the terminal to stop.

- Wishes are kept in `data/wishes.jsonl`. Git ignores that folder.
- To use another port or folder, run `node server.js --port=3000 --data=.test-data`.
- Changes in `public/` show when you reload the page. Changes in `server.js` or `lib/` need a restart.

## Run the tests

```sh
npm test
```

This tests the server and the file storage. To run the storage tests on Postgres as well, put the address of a test database in `TEST_DATABASE_URL`:

```powershell
# PowerShell
$env:TEST_DATABASE_URL = "<address of a test database>"
npm test
```

```sh
# macOS or Linux
TEST_DATABASE_URL="<address of a test database>" npm test
```

The database tests create a schema of their own and remove it afterwards, so the database user must be allowed to create one. No test opens the page in a browser, so check changes in `public/` by hand.

## Deploy on Render

1. Put the code in a GitHub repository.
2. In Render, create a Postgres database on the free plan, in the Singapore region.
3. Create a web service on the free plan, in the same region, and connect the repository by its public address.
4. Give the web service these settings:

| Setting | Value |
|---|---|
| Build command | `npm ci --omit=dev` |
| Start command | `node server.js` |
| Health check path | `/healthz` |
| Environment variable `DATABASE_URL` | The database's internal address |

The server creates its own table. On Render it refuses to start without `DATABASE_URL`, because Render erases a server's own files at every restart and the wishes would be lost. The database address contains a password, so keep it in Render's settings and out of the repository.

To put a new version online, push it to GitHub, then use Manual Deploy in the Render dashboard. Render does not deploy by itself here, because the repository is connected by its public address.

## How wishes are stored and protected

- With `DATABASE_URL` set, wishes are kept in one Postgres table. Without it they go into a text file in `data/`, which is for trying the page on a PC.
- The sender's browser makes a secret random key for each wish. The key is kept in that browser and stored with the wish, and the server never sends it to anyone.
- Only that key can remove the wish or undo the removal. So senders can remove their own wishes, from the browser they used, and nobody can remove somebody else's from the page.
- Each person can remove one wish. Undo gives the chance back. The page has no accounts, so the browser remembers this, not the server.
- A removed wish leaves the list at once. The server erases it after about an hour, or later if it is asleep by then.
- A wish that arrives twice with the same key is saved once. If its sender changed the words in between, the newest words are kept.
- The server checks every wish before saving it. A name or department can have up to 60 characters, a wish 2 to 500.
- Names and wishes are shown as plain text, never as HTML.
- In 10 minutes, one internet address can send 150 wishes and make 100 removals. Each Undo counts as a removal.
- Search engines are asked not to list the page. Apart from its fonts, which come from Google Fonts, the page loads nothing from other sites.

## Limits

- After about 15 quiet minutes the free server goes to sleep. The next visit takes about a minute.
- The free database behind the live page stops on 21 January 2027. From then on the wishes can no longer be read, unless the database is upgraded to a paid plan first. If you deploy your own copy, check the end date of your database in Render.
- The list holds at most 2,000 wishes.
- Anyone who gets the link can read every name and wish. Share it only with colleagues.

## Files

| File | What it does |
|---|---|
| `server.js` | Starts the server and chooses the storage |
| `lib/app.js` | Answers requests, checks wishes, sends live updates, applies the limits |
| `lib/pages.js` | Serves the files in `public/` |
| `lib/database-store.js` | Keeps wishes in Postgres |
| `lib/file-store.js` | Keeps wishes in a text file |
| `public/index.html` | The page |
| `public/style.css` | Its look and animations |
| `public/art.js` | Its illustrations, drawn as SVG |
| `public/app.js` | Its behaviour: form, list, search, snow and music |
| `test/app.test.js` | Tests of the server |
| `test/store.test.js` | Tests of both kinds of storage |
| `.node-version` | The Node.js version that Render uses |
