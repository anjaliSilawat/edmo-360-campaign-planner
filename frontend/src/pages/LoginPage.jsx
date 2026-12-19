import { useState } from "react";
import { api } from "../api";

// the demo users are made by backend/src/config/setupDb.js
const demoPassword = "campaign123";
const demoUsers = [
  { name: "Maya", role: "Marketing", email: "maya@connected.example.edu" },
  {
    name: "Sam",
    role: "Admissions advisor",
    email: "sam@connected.example.edu",
  },
];

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function login(email, password) {
    setError("");
    try {
      onLogin(await api("POST", "/auth/login", { email, password }));
    } catch (error) {
      setError(error.message);
    }
  }

  function handleSubmit(event) {
    event.preventDefault(); // stops the page from reloading
    login(email, password);
  }

  return (
    <main className="login-page">
      <form className="card login-card" onSubmit={handleSubmit}>
        <p className="brand">
          EDMO 360 <span>Campaign Planner</span>
        </p>
        <h1>Log in</h1>

        <label className="field">
          Email
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label className="field">
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>

        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
        <button className="button primary">Log in</button>

        <div className="demo-users">
          <p className="muted">
            There is no sign-up. Click a demo user to log in:
          </p>
          {demoUsers.map((user) => (
            <button
              key={user.email}
              type="button"
              className="button"
              onClick={() => login(user.email, demoPassword)}
            >
              <b>{user.name}</b> {user.role}
            </button>
          ))}
        </div>
      </form>
    </main>
  );
}
