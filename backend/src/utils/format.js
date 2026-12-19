// "2027-01-14" -> "January 14"
function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

// "18:30" -> "6:30 PM"
function formatTime(time) {
  const [hour, minute] = time.split(":");
  const amOrPm = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${minute} ${amOrPm}`;
}

// "headline1" -> "Headline 1", "buttonText" -> "Button text"
function formatField(field) {
  // puts a space before every capital letter and number
  const words = field.replace(/([A-Z0-9])/g, " $1").toLowerCase();
  return words[0].toUpperCase() + words.slice(1);
}

module.exports = { formatDate, formatTime, formatField };
