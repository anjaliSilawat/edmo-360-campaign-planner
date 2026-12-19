require("dotenv").config();

const app = require("./app");
const setupDb = require("./config/setupDb");

// frontend/vite.config.js uses the same port
const port = process.env.BACKEND_PORT || 4000;

function startServer() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing in the .env file");
  }

  app.listen(port, async (error) => {
    // a second copy of the backend stops here, before it opens the database
    // two servers on the same local database would break the data
    if (error) {
      console.log(error.message);
      console.log("Is the backend already running in another terminal?");
      process.exit(1);
    }

    await setupDb();

    console.log(`Backend is running on port ${port}`);
    console.log(process.env.LLM_API_KEY ? "AI texts: on" : "AI texts: off");
  });
}

startServer();
