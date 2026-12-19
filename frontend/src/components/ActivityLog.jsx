import { formatLogTime } from "../format";

// who did what and when, the newest action comes first
export default function ActivityLog({ logs }) {
  return (
    <section className="card activity">
      <h2>Activity log</h2>
      <ol>
        {logs.map((log) => (
          <li key={log.id}>
            <b>{log.action}</b>
            <p className="muted small-text">
              {log.userName}, {formatLogTime(log.createdAt)}
            </p>
            {log.details && (
              <details>
                <summary>Show details</summary>
                <p className="long-text">{log.details}</p>
              </details>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
