import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

const emptyBrief = {
  eventType: "",
  program: "",
  title: "",
  eventDate: "",
  eventTime: "",
  audience: "",
  registrationGoal: "",
  paidBudget: "",
};

const exampleBrief = {
  eventType: "Webinar",
  program: "Online MBA",
  title: "Is an MBA right for you?",
  eventDate: `${new Date().getFullYear() + 1}-01-14`,
  eventTime: "18:30",
  audience: "Working professionals",
  registrationGoal: 100,
  paidBudget: 4000,
};

export default function NewCampaignPage() {
  const [brief, setBrief] = useState(emptyBrief);
  const [eventTypes, setEventTypes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api("GET", "/planner/event-types")
      .then(setEventTypes)
      .catch((error) => setError(error.message));
  }, []);

  // one function for all inputs, the name of the input is the key in the brief
  function handleChange(event) {
    setBrief({ ...brief, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      const campaign = await api("POST", "/planner/campaigns", {
        ...brief,
        registrationGoal: Number(brief.registrationGoal),
        paidBudget: Number(brief.paidBudget),
      });
      navigate(`/campaigns/${campaign.id}`);
    } catch (error) {
      setError(error.message);
      setSaving(false);
    }
  }

  return (
    <>
      <div className="page-title">
        <h1>New campaign</h1>
        <button className="button" onClick={() => setBrief(exampleBrief)}>
          Use an example
        </button>
      </div>

      <form className="card brief-form" onSubmit={handleSubmit}>
        <label className="field">
          Event type
          <select
            name="eventType"
            value={brief.eventType}
            onChange={handleChange}
            required
          >
            <option value="">Choose one</option>
            {eventTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Program
          <input
            name="program"
            value={brief.program}
            onChange={handleChange}
            placeholder="Online MBA"
            maxLength={150}
            required
          />
        </label>
        <label className="field wide">
          Title of the event
          <input
            name="title"
            value={brief.title}
            onChange={handleChange}
            placeholder="Is an MBA right for you?"
            maxLength={150}
            required
          />
        </label>
        <label className="field">
          Date
          <input
            name="eventDate"
            type="date"
            value={brief.eventDate}
            onChange={handleChange}
            min={new Date().toISOString().slice(0, 10)}
            required
          />
        </label>
        <label className="field">
          Time
          <input
            name="eventTime"
            type="time"
            value={brief.eventTime}
            onChange={handleChange}
            required
          />
        </label>
        <label className="field wide">
          Audience
          <input
            name="audience"
            value={brief.audience}
            onChange={handleChange}
            placeholder="Working professionals"
            maxLength={150}
            required
          />
        </label>
        <label className="field">
          Registration goal
          <input
            name="registrationGoal"
            type="number"
            min="1"
            value={brief.registrationGoal}
            onChange={handleChange}
            placeholder="100"
            required
          />
        </label>
        <label className="field">
          Paid budget in dollars
          <input
            name="paidBudget"
            type="number"
            min="0"
            value={brief.paidBudget}
            onChange={handleChange}
            placeholder="4000"
            required
          />
        </label>

        <div className="wide">
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
          <button className="button primary" disabled={saving}>
            {saving ? "Choosing channels..." : "Get recommendations"}
          </button>
        </div>
      </form>
    </>
  );
}
