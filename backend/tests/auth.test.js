const { maya, sam, loginAs } = require("./helpers");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const db = require("../src/config/db");
const setupDb = require("../src/config/setupDb");

beforeAll(async () => {
  await setupDb();
});

afterAll(async () => {
  await db.close();
});

describe("login", () => {
  test("correct email and password", async () => {
    const res = await request(app).post("/api/auth/login").send(maya);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 1, name: "Maya", role: "marketing" });
    expect(res.headers["set-cookie"][0]).toContain("HttpOnly");
  });

  test("wrong password and wrong email give the same error", async () => {
    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: maya.email, password: "wrong" });
    const wrongEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.edu", password: maya.password });

    expect(wrongPassword.status).toBe(401);
    expect(wrongEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(wrongEmail.body);
  });

  test("email and password are required", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect(res.status).toBe(400);
  });

  test("password is saved as a hash", async () => {
    const result = await db.query("SELECT password FROM users");

    expect(result.rows).toHaveLength(2);
    for (const user of result.rows) {
      expect(user.password).not.toContain(maya.password);
    }
  });

  test("user stays logged in after a page reload", async () => {
    const browser = await loginAs(sam);
    const res = await browser.get("/api/auth/me");

    expect(res.status).toBe(200);
    expect(res.body.role).toBe("advisor");
  });
});

describe("who can use the planner", () => {
  test("marketing user can", async () => {
    const browser = await loginAs(maya);
    const res = await browser.get("/api/planner/channels");

    expect(res.status).toBe(200);
    expect(res.body.google_search.cpr).toBe(45);
  });

  test("admissions advisor gets 403 on every planner route", async () => {
    const browser = await loginAs(sam);

    expect((await browser.get("/api/planner/channels")).status).toBe(403);
    expect((await browser.post("/api/planner/anything")).status).toBe(403);
  });

  test("without login gives 401", async () => {
    const res = await request(app).get("/api/planner/channels");
    expect(res.status).toBe(401);
  });

  test("a fake token does not work", async () => {
    const fakeToken = jwt.sign({ id: 2, role: "marketing" }, "wrong-secret");
    const res = await request(app)
      .get("/api/planner/channels")
      .set("Cookie", `token=${fakeToken}`);

    expect(res.status).toBe(401);
  });

  test("an expired token does not work", async () => {
    const oldToken = jwt.sign({ id: 1, role: "marketing" }, "test-secret", {
      expiresIn: -10,
    });
    const res = await request(app)
      .get("/api/planner/channels")
      .set("Cookie", `token=${oldToken}`);

    expect(res.status).toBe(401);
  });

  test("planner is closed after logout", async () => {
    const browser = await loginAs(maya);
    await browser.post("/api/auth/logout");
    const res = await browser.get("/api/planner/channels");

    expect(res.status).toBe(401);
  });
});
