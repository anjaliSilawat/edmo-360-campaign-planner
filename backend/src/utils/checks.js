const channels = require("../config/channels");
const { formatField } = require("./format");

// "guaranteed" or "admission" alone is fine,
// but a promise word and a result word together is not allowed
const promiseWords = [
  "guarantee",
  "promise",
  "assured",
  "100%",
  "100 %",
  "100 percent",
  "100 per cent",
  "hundred percent",
  "money back",
];

const resultWords = [
  "admission",
  "admit",
  "accept",
  "enrol",
  "selection",
  "entry",
  "seat",
  "job",
  "career",
  "hired",
  "employ",
  "placement",
  "place",
  "internship",
  "interview",
  "salary",
  "salaries",
  "outcome",
  "result",
  "success",
];

// these are promises even without the words above
const bannedPhrases = [
  "you will be admitted",
  "you will be accepted",
  "you will be hired",
  "you will be placed",
  "you will get admission",
  "you will get hired",
  "you will get a job",
];

// these are fine, so they are removed before checking
const safePhrases = [
  "not guarantee",
  "n't guarantee",
  "no guarantee",
  "not a guarantee",
  "constitute a guarantee",
  "not promise",
  "n't promise",
  "100% online",
  "100% free",
];

function checkPromises(content) {
  // convert the whole content to one string so that no field is missed
  let text = JSON.stringify(content).toLowerCase();
  text = text.replaceAll("’", "'");
  text = text.replaceAll("'ll", " will"); // you'll -> you will

  for (const phrase of bannedPhrases) {
    if (text.includes(phrase)) {
      return [`"${phrase}" is not allowed because it is a promise`];
    }
  }

  // "admission is not guaranteed" should be allowed
  for (const phrase of safePhrases) {
    text = text.replaceAll(phrase, "");
  }

  const promiseWord = promiseWords.find((word) => text.includes(word));
  const resultWord = resultWords.find((word) => text.includes(word));

  if (promiseWord && resultWord) {
    return [
      `"${promiseWord}" and "${resultWord}" together sound like a promise`,
    ];
  }

  return [];
}

function checkLimits(channelId, content) {
  const limits = channels[channelId].limits;
  const errors = [];

  for (const field in limits) {
    const text = content[field] || "";
    const name = formatField(field);

    if (text.trim() === "") {
      errors.push(`${name} is empty`);
    } else if (text.length > limits[field]) {
      errors.push(
        `${name} has ${text.length} characters, the limit is ${limits[field]}`,
      );
    }
  }

  return errors;
}

function checkConsent(form) {
  const consent = form.fields.find((field) => field.name === "emailConsent");

  if (!consent || consent.type !== "checkbox" || consent.required !== true) {
    return ["The form needs a required email consent checkbox"];
  }

  return [];
}

// returns a list of errors, an empty list means the asset can be approved
function checkAsset(asset) {
  let errors = checkPromises(asset.content);

  if (asset.type === "ad_copy") {
    errors = errors.concat(checkLimits(asset.channelId, asset.content));
  }

  if (asset.type === "registration_form") {
    errors = errors.concat(checkConsent(asset.content));
  }

  return errors;
}

module.exports = { checkAsset };
