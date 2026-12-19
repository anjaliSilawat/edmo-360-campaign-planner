process.env.JWT_SECRET = "test-secret";
delete process.env.LLM_API_KEY; // tests should never use the real LLM

const request = require("supertest");
const app = require("../src/app");

const maya = { email: "maya@connected.example.edu", password: "campaign123" };
const sam = { email: "sam@connected.example.edu", password: "campaign123" };

// agent works like a browser, it remembers the login cookie
async function loginAs(user) {
  const browser = request.agent(app);
  await browser.post("/api/auth/login").send(user);
  return browser;
}

module.exports = { maya, sam, loginAs };
