const channels = require("../config/channels");

const maxBudget = 10000000;

// how the paid budget is divided between the channels, total is 100%
const budgetPercent = {
  google_search: 35,
  linkedin: 30,
  meta: 18,
  retargeting: 15,
  email: 2,
  organic_social: 0,
};

// linkedin is mostly useful for working people and masters programs
const professionalWords = [
  "professional",
  "working",
  "master",
  "mba",
  "manager",
];

// registrations = budget / cpr
function getRegistrations(channelId, budget) {
  const channel = channels[channelId];

  if (!channel) {
    throw new Error("Channel not found");
  }

  if (!Number.isInteger(budget) || budget < 0 || budget > maxBudget) {
    throw new Error(`Budget should be a whole number from 0 to ${maxBudget}`);
  }

  // organic has cpr 0 and we can't divide by 0
  if (channel.cpr === 0) {
    if (budget > 0) {
      throw new Error("This channel is free, so budget should be 0");
    }
    return channel.fixedRegistrations;
  }

  return Math.floor(budget / channel.cpr);
}

// adds up all the channels selected by the user
function getPlanTotal(selectedChannels, goal, paidBudget) {
  let totalBudget = 0;
  let totalRegistrations = 0;

  for (const item of selectedChannels) {
    totalBudget += item.budget;
    totalRegistrations += getRegistrations(item.channelId, item.budget);
  }

  return {
    totalBudget: totalBudget,
    totalRegistrations: totalRegistrations,
    goalReached: totalRegistrations >= goal,
    overBudget: totalBudget > paidBudget,
  };
}

// picks the channels for a brief and gives each one a starting budget
function suggestChannels(brief) {
  const text = `${brief.program} ${brief.audience}`.toLowerCase();
  const forProfessionals = professionalWords.some((word) =>
    text.includes(word),
  );
  const suggestions = [];

  for (const channelId in channels) {
    let percent = budgetPercent[channelId];

    if (!forProfessionals) {
      // skip linkedin and give its share to meta
      if (channelId === "linkedin") continue;
      if (channelId === "meta") percent += budgetPercent.linkedin;
    }

    const budget = Math.floor((brief.paidBudget * percent) / 100);
    suggestions.push({ channelId, budget });
  }

  return suggestions;
}

module.exports = { getRegistrations, getPlanTotal, suggestChannels };
