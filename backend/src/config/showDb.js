// prints what is saved in the local database
//
// all tables:      npm run show-db
// your own query:  npm run show-db "SELECT * FROM campaigns"

const fs = require("fs");
const os = require("os");
const path = require("path");
const { PGlite } = require("@electric-sql/pglite");

// the same folder as in db.js
const dataFolder = path.join(__dirname, "../../data");

// the text after the command, it is empty if there is none
const ownQuery = process.argv[2];

// one query for every table, LEFT() cuts long texts so they fit on the screen
const queries = {
  users: `SELECT id, name, role, email, LEFT(password, 10) AS password
    FROM users ORDER BY id`,

  campaigns: `SELECT id, LEFT(title, 35) AS title, registration_goal AS goal,
      paid_budget AS budget, status
    FROM campaigns ORDER BY id`,

  campaign_options: `SELECT campaign_id AS campaign, channel_id AS channel,
      budget, selected
    FROM campaign_options ORDER BY id`,

  assets: `SELECT campaign_id AS campaign, type, channel_id AS channel,
      status, written_by
    FROM assets ORDER BY id`,

  audit_logs: `SELECT campaign_id AS campaign, users.name AS user,
      LEFT(action, 40) AS action, created_at AS time
    FROM audit_logs JOIN users ON users.id = user_id
    ORDER BY audit_logs.id`,
};

async function showTables(db) {
  for (const table in queries) {
    const { rows } = await db.query(queries[table]);

    for (const row of rows) {
      if (row.time) row.time = row.time.toLocaleString();
    }

    console.log(`\n${table}: ${rows.length} rows`);
    console.table(rows);
  }
  console.log(`\nAll of this is saved in ${dataFolder}`);
}

async function showDb() {
  if (!fs.existsSync(dataFolder)) {
    console.log("There is no database yet, start the app with: npm run dev");
    return;
  }

  // the running app uses this folder, and a second program in the same folder
  // would break the database, so this makes a copy and looks into the copy
  const copy = path.join(os.tmpdir(), `edmo-360-${Date.now()}`);
  fs.cpSync(dataFolder, copy, { recursive: true });
  const db = new PGlite(copy);

  try {
    if (ownQuery) {
      const { rows } = await db.query(ownQuery);
      console.dir(rows, { depth: null }); // null = show everything
    } else {
      await showTables(db);
    }
  } catch (error) {
    console.log(error.message); // for example a typing mistake in the query
  }

  await db.close();
  fs.rmSync(copy, { recursive: true });
}

showDb();
