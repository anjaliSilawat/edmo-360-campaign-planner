import { Link } from "react-router-dom";
import { api } from "../api";

const roleNames = {
  marketing: "Marketing",
  advisor: "Admissions advisor",
};

export default function Header({ user, onLogout }) {
  async function logout() {
    await api("POST", "/auth/logout");
    onLogout();
  }

  return (
    <header className="header">
      <Link to="/" className="brand">
        EDMO 360 <span>Campaign Planner</span>
      </Link>
      <div className="header-user">
        <span>
          <b>{user.name}</b> {roleNames[user.role]}
        </span>
        <button className="button small" onClick={logout}>
          Log out
        </button>
      </div>
    </header>
  );
}
