const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const { checkLogin } = require("../middleware/auth");

const router = express.Router();

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const result = await db.query("SELECT * FROM users WHERE email = $1", [
    email.trim().toLowerCase(),
  ]);
  const user = result.rows[0];

  // same message for both, so nobody can guess which emails exist
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Wrong email or password" });
  }

  const userInfo = { id: user.id, name: user.name, role: user.role };
  const token = jwt.sign(userInfo, process.env.JWT_SECRET, { expiresIn: "1d" });

  // httpOnly means javascript in the browser can't read the token
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 24 * 60 * 60 * 1000, // 1 day
  });
  res.json(userInfo);
});

router.post("/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out" });
});

// the frontend calls this after a page reload to know who is logged in
router.get("/me", checkLogin, (req, res) => {
  res.json({ id: req.user.id, name: req.user.name, role: req.user.role });
});

module.exports = router;
