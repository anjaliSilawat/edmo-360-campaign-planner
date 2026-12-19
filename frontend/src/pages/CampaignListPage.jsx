import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { formatDate } from "../format";

const statusNames = {
  plan: "Planning",
  drafts: "Reviewing drafts",
  launched: "Live",
};

export default function CampaignListPage() {
  const [campaigns, setCampaigns] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("GET", "/planner/campaigns")
      .then(setCampaigns)
      .catch((error) => setError(error.message));
  }, []);

  return (
    <>
      <div className="page-title">
        <h1>Campaigns</h1>
        <Link to="/new" className="button primary">
          New campaign
        </Link>
      </div>

      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
      {!error && !campaigns && <p className="muted">Loading...</p>}

      {campaigns?.length === 0 && (
        <section className="card message-card">
          <h2>No campaigns yet</h2>
          <p>
            Write a short brief for your event, and the planner suggests the
            channels, budgets and texts.
          </p>
          <Link to="/new" className="button primary">
            Plan the first campaign
          </Link>
        </section>
      )}

      {campaigns?.length > 0 && (
        <table className="card campaign-table">
          <thead>
            <tr>
              <th>Campaign</th>
              <th>Event date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((campaign) => (
              <tr key={campaign.id}>
                <td>
                  <Link to={`/campaigns/${campaign.id}`}>{campaign.title}</Link>
                  <div className="muted">{campaign.program}</div>
                </td>
                <td>{formatDate(campaign.eventDate)}</td>
                <td>
                  <span className={`badge ${campaign.status}`}>
                    {statusNames[campaign.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
