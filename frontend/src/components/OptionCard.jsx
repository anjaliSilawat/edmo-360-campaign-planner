import { useState } from "react";
import { formatMoney } from "../format";

export default function OptionCard({ option, cpr, disabled, onSave }) {
  const [selected, setSelected] = useState(option.selected);
  const [budget, setBudget] = useState(option.budget);

  // goes back to the saved values if the server refuses the new ones
  async function save(newSelected) {
    const saved = await onSave({
      selected: newSelected,
      budget: Number(budget),
    });
    if (!saved) {
      setSelected(option.selected);
      setBudget(option.budget);
    }
  }

  function handleSelect() {
    setSelected(!selected);
    save(!selected);
  }

  // only digits can be typed, so a budget is never negative or a text
  function handleBudget(event) {
    setBudget(event.target.value.replace(/\D/g, ""));
  }

  // runs when the user leaves the budget input
  function handleBlur() {
    setBudget(Number(budget)); // an empty input becomes 0
    if (Number(budget) !== option.budget) {
      save(selected);
    }
  }

  // updates while typing, the server calculates it again when it is saved
  const registrations =
    cpr > 0 ? Math.floor(budget / cpr) : option.registrations;

  return (
    <article className={selected ? "card option selected" : "card option"}>
      <label className="option-main">
        <input
          type="checkbox"
          checked={selected}
          onChange={handleSelect}
          disabled={disabled}
        />
        <span>
          <b>{option.name}</b>
          <span>{option.reason}</span>
          <span className="muted">Audience: {option.audience}</span>
        </span>
      </label>

      <div className="option-budget">
        {cpr > 0 ? (
          <label>
            <span className="muted">Budget in $</span>
            <input
              inputMode="numeric"
              maxLength={7}
              aria-label={`Budget for ${option.name} in dollars`}
              value={budget}
              onChange={handleBudget}
              onBlur={handleBlur}
              onKeyDown={(event) => event.key === "Enter" && handleBlur()}
              disabled={disabled}
            />
          </label>
        ) : (
          <b>Free</b>
        )}
        <span>
          <b>{registrations}</b> registrations
        </span>
        {cpr > 0 && (
          <span className="muted">{formatMoney(cpr)} per registration</span>
        )}
      </div>
    </article>
  );
}
