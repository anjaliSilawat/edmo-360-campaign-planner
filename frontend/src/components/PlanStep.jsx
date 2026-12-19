import { useState } from "react";
import { formatMoney } from "../format";
import Meter from "./Meter";
import OptionCard from "./OptionCard";

export default function PlanStep({ campaign, channels, runAction }) {
  const [approving, setApproving] = useState(false);
  const { options, total, registrationGoal, paidBudget } = campaign;
  const nothingSelected = options.every((option) => !option.selected);

  // a budget is saved when the user leaves its input, for example by
  // clicking on this button, so runAction waits for that save first
  async function approvePlan() {
    setApproving(true);
    await runAction("POST", "/approve-plan");
    setApproving(false);
  }

  return (
    <div className="plan-layout">
      <section>
        <h2>Recommended channels</h2>
        <p className="muted">
          Select the channels you want. You can change every budget.
        </p>
        {options.map((option) => (
          <OptionCard
            key={option.channelId}
            option={option}
            cpr={channels[option.channelId].cpr}
            disabled={approving}
            onSave={(changes) =>
              runAction("PUT", `/options/${option.channelId}`, changes)
            }
          />
        ))}
      </section>

      <aside className="card summary">
        <h2>Your plan</h2>

        <Meter
          label="Estimated registrations"
          text={`${total.totalRegistrations} of ${registrationGoal}`}
          value={total.totalRegistrations}
          max={registrationGoal}
          color={total.goalReached ? "green" : "blue"}
        />
        {total.goalReached ? (
          <p className="good-text">✓ Goal reached</p>
        ) : (
          <p className="muted">
            {registrationGoal - total.totalRegistrations} more to reach the goal
          </p>
        )}

        <Meter
          label="Budget"
          text={`${formatMoney(total.totalBudget)} of ${formatMoney(paidBudget)}`}
          value={total.totalBudget}
          max={paidBudget}
          color={total.overBudget ? "red" : "blue"}
        />
        {total.overBudget ? (
          <p className="error-text">
            ! {formatMoney(total.totalBudget - paidBudget)} over the paid budget
          </p>
        ) : (
          <p className="muted">
            {formatMoney(paidBudget - total.totalBudget)} left
          </p>
        )}

        <button
          className="button primary"
          disabled={approving || nothingSelected || total.overBudget}
          onClick={approvePlan}
        >
          {approving ? "Writing the drafts..." : "Approve plan"}
        </button>
        <p className="muted small-text">
          {nothingSelected && "Select at least one channel first."}
          {total.overBudget && "Lower the budgets first."}
          {!nothingSelected &&
            !total.overBudget &&
            "The drafts are written next. The plan can't be changed after this."}
        </p>
      </aside>
    </div>
  );
}
