const bcrypt = require("bcryptjs");
const db = require("./db");

// both demo users have the same password
const demoPassword = "campaign123";

const demoUsers = [
  { name: "Maya", email: "maya@connected.example.edu", role: "marketing" },
  { name: "Sam", email: "sam@connected.example.edu", role: "advisor" },
];

const tables = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('marketing', 'advisor'))
  )`,

  // status goes plan -> drafts -> launched
  `CREATE TABLE IF NOT EXISTS campaigns (
    id SERIAL PRIMARY KEY,
    event_type TEXT NOT NULL,
    program TEXT NOT NULL,
    title TEXT NOT NULL,
    event_date DATE NOT NULL,
    event_time TIME NOT NULL,
    audience TEXT NOT NULL,
    registration_goal INTEGER NOT NULL,
    paid_budget INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'plan'
      CHECK (status IN ('plan', 'drafts', 'launched')),
    created_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  // the channels recommended for a campaign
  `CREATE TABLE IF NOT EXISTS campaign_options (
    id SERIAL PRIMARY KEY,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
    channel_id TEXT NOT NULL,
    audience TEXT NOT NULL,
    reason TEXT NOT NULL,
    budget INTEGER NOT NULL,
    selected BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (campaign_id, channel_id)
  )`,

  // ads, landing page and registration form, channel_id is only for ads
  `CREATE TABLE IF NOT EXISTS assets (
    id SERIAL PRIMARY KEY,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
    type TEXT NOT NULL
      CHECK (type IN ('ad_copy', 'landing_page', 'registration_form')),
    channel_id TEXT,
    content JSON NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'draft'
      CHECK (status IN ('draft', 'approved')),
    written_by TEXT NOT NULL DEFAULT 'template'
  )`,

  // for databases that were made before this column was added
  `ALTER TABLE assets
    ADD COLUMN IF NOT EXISTS written_by TEXT NOT NULL DEFAULT 'template'`,

  // who did what and when
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    action TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
];

// creates the tables and demo users, if they are not there already
async function setupDb() {
  for (const table of tables) {
    await db.query(table);
  }

  // never save the real password, only its hash
  const hashedPassword = await bcrypt.hash(demoPassword, 10);

  for (const user of demoUsers) {
    await db.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [user.name, user.email, hashedPassword, user.role],
    );
  }
}

module.exports = setupDb;
