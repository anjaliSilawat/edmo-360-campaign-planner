const steps = ["Brief", "Recommendations", "Drafts and checks", "Launch"];

// how many steps are finished in every status
const finishedSteps = { plan: 1, drafts: 2, launched: 4 };

export default function Steps({ status }) {
  const finished = finishedSteps[status];

  return (
    <ol className="steps">
      {steps.map((step, i) => {
        let state = "todo";
        if (i < finished) state = "done";
        if (i === finished) state = "current";

        return (
          <li key={step} className={state}>
            <span>{state === "done" ? "✓" : i + 1}</span>
            {step}
          </li>
        );
      })}
    </ol>
  );
}
