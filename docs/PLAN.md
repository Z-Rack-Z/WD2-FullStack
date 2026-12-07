# GameVault build plan (Milestones 1 and 2)

Course project spec: https://joepangallo.github.io/webdev2/project/

## Theme and main collection
The theme is a personal video-game collection tracker. The main collection is `games`,
and each game has these fields:

| field    | type    | notes                                                      |
|----------|---------|------------------------------------------------------------|
| id       | number  | assigned by the server (becomes Mongo `_id` / SQL PK in M3) |
| title    | string  | required                                                   |
| platform | string  | required, e.g. "Switch", "PC", "PS5"                       |
| year     | number  | optional, release year                                     |
| status   | string  | one of `backlog`, `playing`, `completed`, `wishlist`; default `backlog` |
| note     | string  | optional                                                   |

Public vs private (switched on in M4): anyone can browse games (GET); only the owner/admin can add, edit, or delete (POST/PUT/DELETE). An `owner` field gets added in M4, when accounts exist.

## Project layout
```
package.json          express in dependencies; "start": "node server.js"; "dev": "node --watch server.js"; "test": "node --test"
server.js             reads PORT (default 3000), calls app.listen
app.js                builds and exports the Express app (so tests can import it without listening)
routes/pages.js       M1 GET/POST routes about the theme (non-collection)
routes/games.js       express.Router() for /api/games (M2 CRUD)
data/gamesStore.js    in-memory array + async functions getAll/getById/create/update/remove
                      (async now so the M3 database swap leaves the router unchanged)
middleware/logger.js       logs "METHOD url status ms"
middleware/notFound.js     404: JSON {error} for /api/*, plain text otherwise
middleware/errorHandler.js 4-arg handler: bad JSON -> 400, err.status (400-599) honored, else 500 JSON
public/index.html     Vue 3 from CDN (unpkg, global build), no build step
public/app.js         Vue app: fetch list on mount, render from state, add-game form (no reload), delete button
public/styles.css
test/api.test.js      node:test + fetch against the app on an ephemeral port
README.md             what it does, how to run, endpoint list, theme note
.gitignore            node_modules, .env, *.log, local .claude settings
.env.example          PORT=3000
```

## Milestone 1 (commit + tag `milestone-1`)
- `npm start` starts cleanly; port = `process.env.PORT || 3000`.
- GET `/`: home (HTML welcome with links)
- GET `/about`: about the app/theme (JSON)
- GET `/api/platforms`: platform suggestions (JSON)
- GET `/api/statuses`: list of allowed statuses (JSON)
- POST `/api/echo`: reads JSON or urlencoded form body and responds `{ received: <body> }`
- An unknown address gets a 404 "Not found" (JSON for /api, text otherwise) and must never crash or hang the server.
- Middleware in M1: express.json, express.urlencoded, notFound, errorHandler (the error handler turns malformed JSON into a 400).

## Milestone 2 (commit + tag `milestone-2`)
REST endpoints in `routes/games.js`, mounted with `app.use('/api/games', gamesRouter)`:

| Method | Path              | Success                 | Errors                       |
|--------|-------------------|-------------------------|------------------------------|
| GET    | /api/games        | 200 array               |                              |
| GET    | /api/games/:id    | 200 game                | 404 `{error:"Game not found"}` |
| POST   | /api/games        | 201 created game + `Location` header | 400 `{error}` if title/platform missing, wrong types, bad year/status, or over the length limits |
| PUT    | /api/games/:id    | 200 updated game        | 404 / 400                    |
| DELETE | /api/games/:id    | 204 no body             | 404                          |

PUT replaces every editable field (title and platform are required) and keeps the id.
Non-numeric id (e.g. `/api/games/abc`) → 404 JSON (treated as "no such id").
Seed: 3 starter games in memory.

Middleware order in app.js, with the reason for each position:
1. `logger`: first, so every request, including 404s and errors, is logged (it logs on `res.on('finish')` to capture the status).
2. `express.json()` + `express.urlencoded({extended:false})`: parse bodies before any route reads `req.body`.
3. `express.static('public')`: serves the Vue page at `/`. That takes over the M1 home route, so the M1 HTML home moves to `/home` and is kept.
4. Routers: pages router, then `/api/games` router.
5. `notFound`: after all routes, catches anything unmatched.
6. `errorHandler`: last, 4 arguments; catches thrown/next(err) errors, including bad JSON.

Front end: one Vue 3 page (CDN). `data()` holds `games`, `form`, `error`, `loading`; `mounted()` fetches `/api/games`; the list is rendered with `v-for` from state; the form `@submit.prevent` POSTs JSON and pushes the 201 response into state (no reload); a delete button calls DELETE and removes the game from state; filter by status.

## Verification
- `npm test`: node:test checks every route, status codes (200/201/204/400/404), bad JSON → 400, unknown route → 404.
- Manual curl walkthrough recorded in README.
- An overseer agent reviews against the rubric (runs / correct / understandable / yours).
- Codex reviews the final code.
