const channels = require("../config/channels");
const { formatField } = require("./format");

const eventTypes = [
  "Webinar",
  "Information Session",
  "Open House",
  "Campus Tour",
  "Workshop",
];

// true if the value is a text and is not empty
function isText(value) {
  return typeof value === "string" && value.trim() !== "";
}

// 2027-02-31 is not a real date, javascript changes it to 2027-03-03
function isRealDate(text) {
  const date = new Date(text);
  return !isNaN(date) && date.toISOString().slice(0, 10) === text;
}

// returns an error message, or null if the brief is fine
function checkBrief(brief) {
  if (!eventTypes.includes(brief.eventType)) {
    return "Please choose an event type";
  }

  for (const field of ["program", "title", "audience"]) {
    if (!isText(brief[field])) {
      return `Please fill the ${field}`;
    }
    if (brief[field].length > 150) {
      return `The ${field} should be under 150 characters`;
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  if (!isRealDate(brief.eventDate) || brief.eventDate < today) {
    return "Please choose an event date that is not in the past";
  }

  // 00:00 to 23:59
  const time = brief.eventTime;
  if (!isText(time) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return "Please choose an event time";
  }

  const goal = brief.registrationGoal;
  if (!Number.isInteger(goal) || goal < 1 || goal > 100000) {
    return "Registration goal should be a whole number from 1 to 100000";
  }

  const budget = brief.paidBudget;
  if (!Number.isInteger(budget) || budget < 0 || budget > 10000000) {
    return "Paid budget should be a whole number from 0 to 10000000";
  }

  return null;
}

// checks that an edited asset still has all its parts
// returns an error message, or null if the content is fine
function checkContent(asset, content) {
  if (!content || typeof content !== "object") {
    return "Content is missing";
  }

  let textFields = ["headline", "subheadline", "about", "buttonText"];
  if (asset.type === "ad_copy") {
    textFields = Object.keys(channels[asset.channelId].limits);
  }
  if (asset.type === "registration_form") {
    textFields = ["title", "buttonText"];
  }

  for (const field of textFields) {
    if (!isText(content[field])) {
      return `${formatField(field)} is empty`;
    }
  }

  if (asset.type === "landing_page") {
    if (!Array.isArray(content.points) || !content.points.every(isText)) {
      return "points should be a list of texts";
    }
  }

  if (asset.type === "registration_form") {
    if (!Array.isArray(content.fields)) {
      return "fields should be a list";
    }
    for (const field of content.fields) {
      if (
        !field ||
        !isText(field.name) ||
        !isText(field.type) ||
        !isText(field.label)
      ) {
        return "Every form field needs a name, type and label";
      }
    }
  }

  return null;
}

module.exports = { eventTypes, isText, checkBrief, checkContent };
