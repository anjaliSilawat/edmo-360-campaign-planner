import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { api } from "./api";
import Header from "./components/Header";
import LoginPage from "./pages/LoginPage";
import NoAccessPage from "./pages/NoAccessPage";
import CampaignListPage from "./pages/CampaignListPage";
import NewCampaignPage from "./pages/NewCampaignPage";
import CampaignPage from "./pages/CampaignPage";

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // after a reload the login cookie is still there, so ask the backend who it is
  useEffect(() => {
    api("GET", "/auth/me")
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="loading">Loading...</p>;
  }

  if (!user) {
    return <LoginPage onLogin={setUser} />;
  }

  return (
    <>
      <Header user={user} onLogout={() => setUser(null)} />
      <main className="page">
        {/* this only hides the screens, the backend also refuses every request */}
        {user.role === "marketing" ? (
          <Routes>
            <Route path="/" element={<CampaignListPage />} />
            <Route path="/new" element={<NewCampaignPage />} />
            <Route path="/campaigns/:id" element={<CampaignPage />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        ) : (
          <NoAccessPage user={user} />
        )}
      </main>
    </>
  );
}
