const path = require("path");
const { Pool } = require("pg");
const { PGlite } = require("@electric-sql/pglite");
const { attachDatabasePool } = require("@vercel/functions");

let db;

if (process.env.NODE_ENV === "test") {
  // tests use an empty database in memory
  db = new PGlite();
} else if (process.env.DATABASE_URL) {
  // online postgres database
  db = new Pool({ connectionString: process.env.DATABASE_URL });

  // vercel pauses the backend when nobody uses it,
  // this closes the open connections before that happens
  attachDatabasePool(db);

  // without this, one lost connection would stop the whole backend
  db.on("error", (error) => console.log("Database:", error.message));
} else {
  // small postgres that runs inside node, so nothing has to be installed
  db = new PGlite(path.join(__dirname, "../../data"));
}

module.exports = db;
