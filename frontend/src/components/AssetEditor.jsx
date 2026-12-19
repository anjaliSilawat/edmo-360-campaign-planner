import { useState } from "react";
import { formatField } from "../format";
import FormFieldsEditor from "./FormFieldsEditor";

// these get a bigger input, the others get one line
const longTexts = ["text", "body", "post", "about"];

export default function AssetEditor({
  asset,
  limits,
  disabled,
  onSave,
  onCancel,
}) {
  const [content, setContent] = useState(asset.content);

  // points and fields are lists, they have their own inputs below
  const textFields = Object.keys(content).filter(
    (field) => typeof content[field] === "string",
  );

  function change(field, value) {
    setContent({ ...content, [field]: value });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const newContent = { ...content };
    if (content.points) {
      newContent.points = content.points.filter((point) => point.trim() !== "");
    }
    onSave(newContent);
  }

  return (
    <form className="editor" onSubmit={handleSubmit}>
      {textFields.map((field) => {
        const length = content[field].length;
        const limit = limits?.[field];

        return (
          <label key={field} className="field">
            <span>
              {formatField(field)}
              {limit && (
                <span className={length > limit ? "error-text" : "muted"}>
                  {length}/{limit}
                </span>
              )}
            </span>
            {longTexts.includes(field) ? (
              <textarea
                rows={6}
                value={content[field]}
                onChange={(event) => change(field, event.target.value)}
                required
              />
            ) : (
              <input
                value={content[field]}
                onChange={(event) => change(field, event.target.value)}
                required
              />
            )}
          </label>
        );
      })}

      {content.points && (
        <label className="field">
          Points, one on every line
          <textarea
            rows={4}
            value={content.points.join("\n")}
            onChange={(event) =>
              change("points", event.target.value.split("\n"))
            }
          />
        </label>
      )}

      {content.fields && (
        <FormFieldsEditor
          fields={content.fields}
          onChange={(fields) => change("fields", fields)}
        />
      )}

      <div className="buttons">
        <button className="button primary" disabled={disabled}>
          Save
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
