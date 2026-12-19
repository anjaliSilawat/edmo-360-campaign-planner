import { useEffect, useRef, useState } from "react";
import AssetCard from "./AssetCard";
import Meter from "./Meter";

export default function DraftsStep({
  campaign,
  channels,
  running,
  runAction,
  reload,
}) {
  const [editingId, setEditingId] = useState(null); // the draft in the editor
  const dialog = useRef(null);
  const { assets, options } = campaign;

  // one ad for every selected channel, plus the landing page and the form
  const selected = options.filter((option) => option.selected);
  const ready = assets.length >= selected.length + 2;

  // after a page reload the drafts can still be on the way, so look again
  useEffect(() => {
    if (ready) return;
    const timer = setInterval(reload, 2000);
    return () => clearInterval(timer);
  }, [ready]);

  if (!ready) {
    return (
      <section className="card message-card">
        <h2>Writing the drafts...</h2>
        <p>
          This takes a few seconds. If nothing appears after a minute, please
          create the campaign again.
        </p>
      </section>
    );
  }

  const approved = assets.filter((asset) => asset.status === "approved");
  const allApproved = approved.length === assets.length;

  let hint =
    "Check every draft. The launch opens when all of them are approved.";
  if (allApproved) {
    hint = "Everything is approved. You can launch the campaign now.";
  }
  if (allApproved && editingId) {
    hint = "Save or cancel your edit before the launch.";
  }

  function launch() {
    dialog.current.close();
    runAction("POST", "/launch", { confirm: true });
  }

  return (
    <>
      <section className="card drafts-bar">
        <Meter
          label="Approved"
          text={`${approved.length} of ${assets.length}`}
          value={approved.length}
          max={assets.length}
          color={allApproved ? "green" : "blue"}
        />
        <button
          className="button primary"
          disabled={!allApproved || editingId !== null || running !== ""}
          onClick={() => dialog.current.showModal()}
        >
          {running === "/launch" ? "Launching..." : "Launch campaign"}
        </button>
        <p className="muted">{hint}</p>
      </section>

      <div className="asset-list">
        {assets.map((asset) => (
          <AssetCard
            key={asset.id}
            asset={asset}
            limits={channels[asset.channelId]?.limits}
            running={running}
            runAction={runAction}
            editingId={editingId}
            setEditingId={setEditingId}
          />
        ))}
      </div>

      <dialog ref={dialog} className="card">
        <h2>Launch this campaign?</h2>
        <p>These will go live, and nothing can be changed after that:</p>
        <ul>
          {assets.map((asset) => (
            <li key={asset.id}>{asset.name}</li>
          ))}
        </ul>
        <p className="muted">
          This is a simulation. Nothing is really sent or paid.
        </p>
        {/* the first button gets the focus, so Enter does not launch by mistake */}
        <div className="buttons">
          <button className="button" onClick={() => dialog.current.close()}>
            Cancel
          </button>
          <button className="button primary" onClick={launch}>
            Yes, launch now
          </button>
        </div>
      </dialog>
    </>
  );
}
