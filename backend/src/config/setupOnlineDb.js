// vercel runs this file on every deployment, see vercel.json
// it creates the tables and the demo users in the online database

for (const name of ["DATABASE_URL", "JWT_SECRET"]) {
  if (!process.env[name]) {
    console.log(`Please add ${name} to the environment variables on Vercel`);
    process.exit(1);
  }
}

const setupDb = require("./setupDb");

setupDb().then(() => {
  console.log("The online database is ready");
  process.exit();
});
