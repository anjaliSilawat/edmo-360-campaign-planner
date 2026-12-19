import AssetEditor from "./AssetEditor";
import AssetPreview from "./AssetPreview";

// shows one draft with its buttons
// the live page uses it too, but without runAction, so there are no buttons
export default function AssetCard({
  asset,
  limits,
  running,
  runAction,
  editingId,
  setEditingId,
}) {
  const path = `/assets/${asset.id}`;
  const editing = editingId === asset.id;
  const approved = asset.status === "approved";
  const blocked = asset.errors.length > 0;
  const writing = running === `${path}/regenerate`;

  async function save(content) {
    const saved = await runAction("PUT", path, { content });
    if (saved) {
      setEditingId(null);
    }
  }

  let badge = <span className="badge">Draft</span>;
  if (approved) badge = <span className="badge approved">✓ Approved</span>;
  if (blocked) badge = <span className="badge blocked">! Needs changes</span>;

  return (
    <article className="card asset">
      <header>
        <h3>{asset.name}</h3>
        {badge}
        <p className="muted small-text">Written by {asset.writtenBy}</p>
      </header>

      {editing ? (
        <AssetEditor
          asset={asset}
          limits={limits}
          disabled={running !== ""}
          onSave={save}
          onCancel={() => setEditingId(null)}
        />
      ) : (
        <AssetPreview asset={asset} />
      )}

      {blocked && !editing && (
        <div className="problems">
          <b>Fix this before approving:</b>
          <ul>
            {asset.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {runAction && !editing && (
        <footer className="buttons">
          {!approved && (
            <button
              className="button primary"
              disabled={blocked || running !== ""}
              onClick={() => runAction("POST", `${path}/approve`)}
            >
              Approve
            </button>
          )}
          <button
            className="button"
            disabled={running !== "" || editingId !== null}
            onClick={() => setEditingId(asset.id)}
          >
            Edit
          </button>
          <button
            className="button"
            disabled={running !== ""}
            onClick={() => runAction("POST", `${path}/regenerate`)}
          >
            {writing ? "Writing..." : "Regenerate"}
          </button>
          {approved && (
            <span className="muted small-text">
              A change removes the approval.
            </span>
          )}
        </footer>
      )}
    </article>
  );
}
