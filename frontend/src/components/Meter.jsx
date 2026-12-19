// a bar that shows how much of the maximum is reached
// the color never stands alone, the text next to it says the same thing
export default function Meter({ label, text, value, max, color = "blue" }) {
  const percent = max > 0 ? Math.min((value / max) * 100, 100) : 0;

  return (
    <div className={`meter ${color}`}>
      <p>
        {label} <b>{text}</b>
      </p>
      <div className="meter-track">
        <div className="meter-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
