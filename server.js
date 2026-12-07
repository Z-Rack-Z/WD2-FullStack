// Entry point: `npm start` runs this file.
// It only starts the server; the app itself is built in app.js.
const app = require('./app');

const PORT = process.env.PORT || 3000;

// Express 5 passes startup errors (e.g. port already in use) to this callback.
app.listen(PORT, (err) => {
  if (err) {
    console.error(`Could not start on port ${PORT}: ${err.message}`);
    process.exit(1);
  }
  console.log(`GameVault listening on http://localhost:${PORT}`);
});
