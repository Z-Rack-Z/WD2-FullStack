# GameVault

A personal video-game collection tracker built with Node.js, Express and Vue.

## Theme and main collection

The theme is my own game collection: the video games I own, am playing, have finished,
or want to buy. The main collection is `games`. Each game has an `id`, `title`,
`platform`, `year`, `status` (`backlog`, `playing`, `completed`, `wishlist`) and a `note`.
Once accounts arrive in Milestone 4, anyone will be able to browse the collection, but
only the owner will be able to add, edit or delete games.

## Run it

Requires Node.js 20 or newer.

```bash
git clone <this repository's URL> gamevault
cd gamevault
npm install
npm start
```

Open http://localhost:3000 to use the app. To use another port: `PORT=4000 npm start`
(PowerShell: `$env:PORT=4000; npm start`). Run the automated checks with `npm test`.

For now (Milestone 2) the data lives in memory, so it goes back to the three starter
games every time the server restarts.

## Games API (Milestone 2)

| Method | Path              | What it does                       | Success          | Errors |
|--------|-------------------|------------------------------------|------------------|--------|
| GET    | `/api/games`      | List all games (`?status=playing` filters) | 200 array        |        |
| GET    | `/api/games/:id`  | Get one game                       | 200 game         | 404 `{"error":"Game not found"}` |
| POST   | `/api/games`      | Add a game                         | 201 game + `Location` header | 400 `{"error": ...}` on missing/invalid fields |
| PUT    | `/api/games/:id`  | Replace a game's fields            | 200 game         | 404, 400 |
| DELETE | `/api/games/:id`  | Remove a game                      | 204 no body      | 404 |

`title` (up to 200 characters) and `platform` are required strings; `year` (1950 to 2100),
`status` and `note` (up to 1000 characters) are optional. `platform` is free text, so retro
or rare systems are fine; `/api/platforms` only lists suggestions for the form.
PUT replaces the whole game: any of `year`, `status` or `note` left out go back to their
defaults (`null`, `backlog`, `""`). An unknown `?status=` filter gets 400.
PUT checks the body before it looks up the id, so a bad body always gets 400, and a
valid body sent to an id that doesn't exist gets 404.

```bash
curl -i -X POST http://localhost:3000/api/games \
  -H "Content-Type: application/json" \
  -d '{"title":"Celeste","platform":"Switch","year":2018,"status":"completed"}'
# HTTP/1.1 201 Created
# Location: /api/games/4
# {"title":"Celeste","platform":"Switch","year":2018,"status":"completed","note":"","id":4}

curl -i http://localhost:3000/api/games/999
# HTTP/1.1 404 Not Found
# {"error":"Game not found"}
```

## Other routes (Milestone 1)

| Method | Path             | What it does                                         |
|--------|------------------|------------------------------------------------------|
| GET    | `/`              | The Vue front end (`public/index.html`)              |
| GET    | `/home`          | Original Milestone 1 home page                       |
| GET    | `/about`         | About the app and its main collection (JSON)         |
| GET    | `/api/platforms` | Suggested platforms for the form (JSON)              |
| GET    | `/api/statuses`  | Allowed play statuses (JSON)                         |
| POST   | `/api/echo`      | Reads a JSON or form body and answers with it        |
| any    | anything else    | 404 "Not found" (JSON under `/api`, text elsewhere)  |

## Middleware order (app.js)

1. Request logger. It goes first so every request gets logged. It writes its line when
   the response finishes, so the log shows the real status code, 404s and errors included.
2. Body parsers (`express.json`, `express.urlencoded`), so `req.body` is ready before any
   route reads it.
3. Static files (`express.static('public')`), which serve the Vue page and its JS and CSS.
4. Routers: `routes/pages.js`, then `routes/games.js` mounted with `app.use('/api/games', ...)`.
5. Not found. It comes after every route, so it only runs when nothing matched.
6. Error handler (4 arguments). It goes last so it can catch errors from everything above.
   Malformed JSON, for example, gets a 400 JSON response.

## Front end

`public/index.html` and `public/app.js` make up a single Vue 3 page. Vue is loaded from a
CDN, so there is no build step. On load the page fetches `/api/games` into Vue state and
renders the list with `v-for`.
The add form uses `@submit.prevent` and `fetch` to POST JSON, then pushes the server's
201 response into state, so the new game appears without a page reload. The page also
loads `/api/platforms` (autocomplete suggestions for the free-text Platform field) and
`/api/statuses`, filters the list by status, deletes with a confirmation, and shows
loading, empty and error states.

## Project layout

```
server.js                   starts the server (reads PORT)
app.js                      builds the Express app and its middleware, in order
routes/pages.js             home, about, and theme routes
routes/games.js             REST API for the games collection
data/gamesStore.js          in-memory storage (swapped for a database in Milestone 3)
data/constants.js           suggested platforms and allowed statuses
middleware/logger.js        request logger
middleware/notFound.js      404 for unknown addresses
middleware/errorHandler.js  turns errors into JSON responses
public/                     Vue front end (index.html, app.js, styles.css)
test/api.test.js            automated checks (npm test)
docs/PLAN.md                build plan
```

## Decisions and reflection
I already keep track of the video games I play, so I thought it would be a good idea to add them here.
I'd also like to rate games once I've completed them and keep a list of my first-playthrough ratings.
The data code lives in one file, so switching to a database in Milestone 3 won't touch the routes. 
The hardest things to understand and implement were the middleware order and status codes like 201 and 204, and I still have yet to fully grasp them. 
One thing I would change in the future is giving myself more time to prepare before designing a program. I built this by rough coding and designing the app and asking AI for advice.

