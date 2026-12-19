const consentField = {
  name: "emailConsent",
  type: "checkbox",
  label: "I agree to receive emails from Connected University about this event",
  required: true,
};

// edits the list of questions in the registration form
export default function FormFieldsEditor({ fields, onChange }) {
  const hasConsent = fields.some((field) => field.name === "emailConsent");

  function changeField(index, changes) {
    onChange(
      fields.map((field, i) =>
        i === index ? { ...field, ...changes } : field,
      ),
    );
  }

  function removeField(index) {
    onChange(fields.filter((field, i) => i !== index));
  }

  function addQuestion() {
    // the time is used as a name, because every name should be different
    const name = `question${Date.now()}`;
    onChange([...fields, { name, type: "text", label: "", required: false }]);
  }

  return (
    <fieldset className="form-fields">
      <legend>Questions in the form</legend>

      {fields.map((field, i) => (
        <div key={field.name} className="form-field-row">
          <input
            value={field.label}
            onChange={(event) => changeField(i, { label: event.target.value })}
            placeholder="Type your question"
            aria-label="Question"
            required
          />
          <label className="check">
            <input
              type="checkbox"
              checked={field.required}
              onChange={(event) =>
                changeField(i, { required: event.target.checked })
              }
            />
            Required
          </label>
          <button
            type="button"
            className="button small"
            onClick={() => removeField(i)}
          >
            Remove
          </button>
        </div>
      ))}

      <div className="buttons">
        <button type="button" className="button small" onClick={addQuestion}>
          Add question
        </button>
        {!hasConsent && (
          <button
            type="button"
            className="button small"
            onClick={() => onChange([...fields, consentField])}
          >
            Add email consent
          </button>
        )}
      </div>
    </fieldset>
  );
}
