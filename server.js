// Entry point: `npm start` runs this file.
// It only starts the server; the app itself is built in app.js.
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`GameVault listening on http://localhost:${PORT}`);
});
