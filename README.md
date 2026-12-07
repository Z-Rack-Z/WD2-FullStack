# GameVault

A personal video-game collection tracker built with Node.js and Express.

## Theme and main collection

**Theme:** I keep track of the video games I own, am playing, have finished, or want to buy.
**Main collection:** `games`. Each game has a `title`, `platform`, `year`, `status`
(`backlog`, `playing`, `completed`, `wishlist`) and a `note`. Browsing the collection
will be public. Adding, editing and deleting games will be private to the owner once
accounts arrive in Milestone 4.

## Run it

Requires Node.js 18 or newer.

```bash
npm install
npm start
```

Then open http://localhost:3000. To use another port: `PORT=4000 npm start`
(PowerShell: `$env:PORT=4000; npm start`).

## Routes (Milestone 1)

| Method | Path             | What it does                                         |
|--------|------------------|------------------------------------------------------|
| GET    | `/`              | Home page                                            |
| GET    | `/about`         | About the app and its main collection (JSON)         |
| GET    | `/api/platforms` | Platforms a game can be on (JSON)                    |
| GET    | `/api/statuses`  | Allowed play statuses (JSON)                         |
| POST   | `/api/echo`      | Reads a JSON or form body and answers with it        |
| any    | anything else    | 404 "Not found" (JSON under `/api`, text elsewhere)  |

Try the POST route:

```bash
curl -X POST http://localhost:3000/api/echo -H "Content-Type: application/json" -d '{"title":"Hades","platform":"PC"}'
# {"received":{"title":"Hades","platform":"PC"}}
```

## Project layout

```
server.js               starts the server (reads PORT)
app.js                  builds the Express app and its middleware
routes/pages.js         home, about, and theme routes
middleware/notFound.js  404 for unknown addresses
middleware/errorHandler.js  turns errors (e.g. bad JSON) into JSON responses
```
