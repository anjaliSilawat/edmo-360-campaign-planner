export default function NoAccessPage({ user }) {
  return (
    <section className="card message-card">
      <h1>You don't have access to the campaign planner</h1>
      <p>
        Hi {user.name}, you are logged in as an admissions advisor. Only the
        marketing team can plan, approve and launch campaigns.
      </p>
      <p className="muted">
        If you need access, please ask the marketing team.
      </p>
    </section>
  );
}
