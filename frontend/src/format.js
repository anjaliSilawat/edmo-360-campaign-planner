// 4000 -> "$4,000"
export function formatMoney(amount) {
  return "$" + amount.toLocaleString("en-US");
}

// "2027-01-14" -> "January 14, 2027"
export function formatDate(date) {
  return new Date(`${date}T00:00`).toLocaleDateString("en-US", {
    dateStyle: "long",
  });
}

// "18:30" -> "6:30 PM"
export function formatTime(time) {
  return new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
    timeStyle: "short",
  });
}

// when something happened, in the timezone of the user -> "Dec 18, 2026, 8:45 PM"
export function formatLogTime(time) {
  return new Date(time).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// "headline1" -> "Headline 1", "buttonText" -> "Button text"
export function formatField(field) {
  // puts a space before every capital letter and number
  const words = field.replace(/([A-Z0-9])/g, " $1").toLowerCase();
  return words[0].toUpperCase() + words.slice(1);
}
