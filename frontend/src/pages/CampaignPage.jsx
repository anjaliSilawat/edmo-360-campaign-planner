import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { formatDate, formatTime } from "../format";
import Steps from "../components/Steps";
import PlanStep from "../components/PlanStep";
import DraftsStep from "../components/DraftsStep";
import LiveStep from "../components/LiveStep";
import ActivityLog from "../components/ActivityLog";

export default function CampaignPage() {
  const { id } = useParams();
  const url = `/planner/campaigns/${id}`;

  const [campaign, setCampaign] = useState(null);
  const [channels, setChannels] = useState(null);
  const [running, setRunning] = useState(""); // the action that is running now
  const [error, setError] = useState("");
  const lastAction = useRef(Promise.resolve());
  const failures = useRef(0); // how many actions have failed so far

  function loadCampaign() {
    return api("GET", url)
      .then(setCampaign)
      .catch((error) => setError(error.message));
  }

  useEffect(() => {
    loadCampaign();
    api("GET", "/planner/channels")
      .then(setChannels)
      .catch((error) => setError(error.message));
  }, [url]);

  // start at the top of the page when the next step opens
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [campaign?.status]);

  // every action returns the updated campaign, so all buttons can use this
  // returns true if the action worked
  async function sendAction(method, path, body) {
    setRunning(path);
    setError("");
    try {
      setCampaign(await api(method, url + path, body));
      return true;
    } catch (error) {
      failures.current++;
      setError(error.message);
      await loadCampaign(); // maybe another user changed it
      return false;
    } finally {
      setRunning("");
    }
  }

  // if the user clicks fast, an action waits for the one before it,
  // so the answers can't come back in the wrong order
  function runAction(method, path, body) {
    const failuresBefore = failures.current;

    lastAction.current = lastAction.current.then(() => {
      // the action before this one failed, so this one is not sent
      // example: a plan is not approved if its new budget was not saved
      if (failures.current > failuresBefore) return false;

      return sendAction(method, path, body);
    });
    return lastAction.current;
  }

  if (!campaign || !channels) {
    return error ? (
      <p className="error-text" role="alert">
        {error}
      </p>
    ) : (
      <p className="muted">Loading...</p>
    );
  }

  const stepProps = { campaign, channels, running, runAction };

  return (
    <>
      <Link to="/" className="back-link">
        ← All campaigns
      </Link>
      <h1>{campaign.title}</h1>
      <p className="muted">
        {campaign.eventType} for {campaign.program} ·{" "}
        {formatDate(campaign.eventDate)} at {formatTime(campaign.eventTime)} ·{" "}
        {campaign.audience}
      </p>

      <Steps status={campaign.status} />

      {campaign.status === "plan" && <PlanStep {...stepProps} />}
      {campaign.status === "drafts" && (
        <DraftsStep {...stepProps} reload={loadCampaign} />
      )}
      {campaign.status === "launched" && <LiveStep {...stepProps} />}

      <ActivityLog logs={campaign.logs} />

      {error && (
        <div className="toast" role="alert">
          {error}
          <button onClick={() => setError("")} aria-label="Close">
            ✕
          </button>
        </div>
      )}
    </>
  );
}
