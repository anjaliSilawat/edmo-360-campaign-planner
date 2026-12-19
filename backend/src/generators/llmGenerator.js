// writes the texts with an LLM, it has the same functions as templateGenerator.js

const channels = require("../config/channels");
const { formatDate, formatTime } = require("../utils/format");

// gemini, groq and many others accept the same openai format,
// so the provider can be changed from .env without changing this code
const defaultUrl =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const defaultModel = "gemini-3.5-flash-lite";

const rules = `You write marketing texts for Connected University.
- Use only the facts you are given. Do not invent prices, numbers, names or links.
- Never promise admission, a job, a salary or any other result.
- Stay inside the character limits. Spaces are counted too.
- Answer only with JSON, with the same keys as the JSON you are given.`;

// how the text should sound in every place
const tips = {
  google_search: "Short and direct. Use the program name in headline1.",
  linkedin: "Professional tone.",
  meta: "Friendly tone, like talking to one person.",
  retargeting: "A reminder for people who saw our page but did not register.",
  email:
    "For people who already asked us about the program. Under 120 words. Start with a greeting, give the registration link and end with how to unsubscribe.",
  organic_social: "Friendly, 2 or 3 short sentences and 1 or 2 hashtags.",
  landing_page: "Explain what happens at the event and who it is for.",
};

// milliseconds to wait before the second and the third try
const waitTimes = [1000, 2000];

function wait(time) {
  return new Promise((resolve) => setTimeout(resolve, time));
}

function sendToLlm(prompt, signal) {
  return fetch(process.env.LLM_URL || defaultUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.LLM_MODEL || defaultModel,
      messages: [
        { role: "system", content: rules },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      max_tokens: 4000,
    }),
    signal,
  });
}

// sends the brief and an empty JSON, the LLM sends the same JSON back filled
async function askLlm(brief, task, emptyJson) {
  const prompt = `Event type: ${brief.eventType}
Program: ${brief.program}
Title: ${brief.title}
Date: ${formatDate(brief.eventDate)} at ${formatTime(brief.eventTime)}
Audience: ${brief.audience}
Registration link: https://connected.example.edu/register

${task}

Fill this JSON:
${JSON.stringify(emptyJson, null, 2)}`;

  // stop after 20 seconds, all tries together
  const signal = AbortSignal.timeout(20000);
  let response = await sendToLlm(prompt, signal);

  // 503 means the LLM is too busy right now, so ask again after a moment
  for (const time of waitTimes) {
    if (response.status !== 503) break;
    await wait(time);
    response = await sendToLlm(prompt, signal);
  }

  if (!response.ok) {
    throw new Error(`the LLM answered with status ${response.status}`);
  }

  const data = await response.json();
  const text = data.choices[0].message.content;

  // sometimes there are extra words around the JSON
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return JSON.parse(json);
}

async function writeReasons(brief, options) {
  const emptyJson = {};
  for (const option of options) {
    emptyJson[option.channelId] = {
      audience: "who should see it, max 90 characters",
      reason: "why this channel fits this event, max 140 characters",
    };
  }

  const task = "We want to advertise this event on the channels below.";
  const answer = await askLlm(brief, task, emptyJson);

  // take only these two, so the LLM can never change a budget
  return options.map((option) => ({
    ...option,
    audience: answer[option.channelId]?.audience,
    reason: answer[option.channelId]?.reason,
  }));
}

// tells the LLM which fields to write, like { headline1: "max 27 characters" }
function getEmptyContent(asset) {
  if (asset.type === "landing_page") {
    return {
      headline: "max 60 characters",
      subheadline: "max 120 characters, with the date and time",
      about: "2 or 3 sentences",
      points: ["max 60 characters", "max 60 characters", "max 60 characters"],
      buttonText: "max 20 characters",
    };
  }

  const limits = channels[asset.channelId].limits;
  const content = {};
  for (const field in limits) {
    // LLMs are not good at counting letters, so ask for 10% less
    content[field] = `max ${Math.floor(limits[field] * 0.9)} characters`;
  }
  return content;
}

// one request for all the assets, because free plans allow only a few requests
async function writeAssets(brief, assets) {
  const emptyJson = {};
  let task = "Write the texts for this event.";

  for (const asset of assets) {
    // the form must always have the consent checkbox, so only templates write it
    if (asset.type === "registration_form") continue;

    const name = asset.channelId || asset.type;
    emptyJson[name] = getEmptyContent(asset);
    task += `\n${name}: ${tips[name]}`;

    // on regenerate the asset already has a text
    if (asset.content) {
      task += `\nIt should be different from: ${JSON.stringify(asset.content)}`;
    }
  }

  if (Object.keys(emptyJson).length === 0) {
    return [];
  }

  const answer = await askLlm(brief, task, emptyJson);

  return assets.map((asset) => ({
    ...asset,
    content: answer[asset.channelId || asset.type],
    writtenBy: "AI",
  }));
}

module.exports = { writeReasons, writeAssets };
