const { formatField } = require("./format");

// makes a value easy to read, because nobody wants to read JSON in the log
function toText(value) {
  if (typeof value === "string") {
    return `"${value}"`;
  }

  // the points of the landing page or the questions of the form
  if (Array.isArray(value)) {
    const items = value.map((item) => {
      if (typeof item === "string") return item;
      const required = item.required ? "required" : "optional";
      return `${item.label} (${item.type}, ${required})`;
    });
    return items.join(", ");
  }

  if (value === true) return "yes";
  if (value === false) return "no";

  return value;
}

// tells what is different, for the audit log
// example: Budget: 1200 -> 1500
function describeChanges(oldData, newData) {
  const changes = [];

  for (const key in newData) {
    const oldValue = oldData[key];
    const newValue = newData[key];

    // lists can't be compared with !==, so compare them as JSON
    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      changes.push(
        `${formatField(key)}: ${toText(oldValue)} -> ${toText(newValue)}`,
      );
    }
  }

  return changes.join("\n");
}

module.exports = describeChanges;
