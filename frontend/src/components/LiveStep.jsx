import { formatLogTime, formatMoney } from "../format";
import AssetCard from "./AssetCard";

export default function LiveStep({ campaign }) {
  const { options, assets, logs, total, registrationGoal } = campaign;
  const launch = logs.find((log) => log.action === "Launched the campaign");

  return (
    <>
      <section className="card live">
        <h2>✓ The campaign is live</h2>
        {launch && (
          <p className="muted">
            Launched by {launch.userName} on {formatLogTime(launch.createdAt)}.
            This is a simulation, nothing was really sent or paid.
          </p>
        )}

        <table>
          <thead>
            <tr>
              <th>What went live</th>
              <th>Budget</th>
              <th>Estimated registrations</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((asset) => {
              // the landing page and the form have no channel and no budget
              const option = options.find(
                (option) => option.channelId === asset.channelId,
              );
              return (
                <tr key={asset.id}>
                  <td>{asset.name}</td>
                  <td>{option ? formatMoney(option.budget) : "–"}</td>
                  <td>{option ? option.registrations : "–"}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td>
              <td>{formatMoney(total.totalBudget)}</td>
              <td>
                {total.totalRegistrations} (goal: {registrationGoal})
              </td>
            </tr>
          </tfoot>
        </table>
      </section>

      <h2>What people see</h2>
      <div className="asset-list">
        {assets.map((asset) => (
          <AssetCard key={asset.id} asset={asset} />
        ))}
      </div>
    </>
  );
}
