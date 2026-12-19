// writes all the text from templates, so it works without internet or any key

const { formatDate, formatTime } = require("../utils/format");

// a new version number picks the next text from each list,
// so the user gets something different on regenerate
const hooks = [
  "Thinking about your next step?",
  "Have questions? Get clear answers.",
  "Find out if this is right for you.",
];

const actions = ["Save your spot", "Register today", "Sign up now"];

const details = [
  "Meet our faculty, ask your questions and learn how to apply.",
  "Talk to our faculty and current students about the program.",
  "See how the classes, fees and applications work.",
];

const reminders = [
  "Still thinking about it?",
  "Your spot is waiting",
  "There is still time to join",
];

const pagePoints = [
  "Meet our faculty and current students",
  "Learn about classes, fees and how to apply",
  "Ask your questions live",
  "Hear what a normal week looks like",
  "Find out which documents you need",
];

const formQuestions = [
  { name: "startDate", label: "When do you want to start?" },
  { name: "lastDegree", label: "What is your last degree?" },
  { name: "question", label: "What would you like to ask us?" },
];

// ads have little space, so they use the short names
const shortDegrees = {
  "Master of Business Administration": "MBA",
  "Master of Science": "MS",
  "Master of Arts": "MA",
  "Bachelor of Science": "BS",
  "Bachelor of Arts": "BA",
};

// a text that ends with one of these looks unfinished
const smallWords = ["a", "and", "for", "in", "of", "our", "the", "to", "with"];

// cuts a long text after a full word so that it fits in the limit
function shorten(text, limit) {
  if (text.length <= limit) {
    return text;
  }

  const words = text.slice(0, limit + 1).split(" ");
  if (words.length === 1) {
    return text.slice(0, limit); // one very long word
  }
  words.pop(); // only a part of this word fits

  // "Certificate in Health and" -> "Certificate in Health"
  while (words.length > 1 && smallWords.includes(words.at(-1).toLowerCase())) {
    words.pop();
  }
  return words.join(" ");
}

// "Master of Science in Nursing" -> "MS in Nursing"
function shortenDegree(program) {
  for (const degree in shortDegrees) {
    program = program.replace(degree, shortDegrees[degree]);
  }
  return program;
}

// "Bachelor of Nursing Open" would look like a mistake,
// so the event type is only used if all of it fits
function writeHeadline(program, eventType, limit) {
  const headline = `${program} ${eventType}`;

  if (headline.length <= limit) {
    return headline;
  }
  return shorten(program, limit);
}

// adds to every channel who will see the ad and why we recommend it
async function writeReasons(brief, options) {
  const { program, audience } = brief;

  const reasons = {
    google_search: {
      audience: `People searching online for ${program}`,
      reason:
        "They are already looking for this program, so they are more likely to register.",
    },
    linkedin: {
      audience: `${audience}, chosen by job title and experience`,
      reason: "LinkedIn is the best place to reach working professionals.",
    },
    meta: {
      audience: `${audience} on Facebook and Instagram`,
      reason: "It reaches a lot of people at a low cost per registration.",
    },
    retargeting: {
      audience: `People who visited the ${program} page but did not register`,
      reason: "They already know us, so a reminder can bring them back.",
    },
    email: {
      audience: `Students who already asked us about ${program}`,
      reason: "We already have their email, so it costs very little.",
    },
    organic_social: {
      audience: "People who follow Connected University",
      reason: "Posts are free and they support the paid ads.",
    },
  };

  return options.map((option) => ({ ...option, ...reasons[option.channelId] }));
}

function writeAd(brief, channelId, version) {
  const program = shorten(shortenDegree(brief.program), 40);
  const eventType = brief.eventType;
  const date = formatDate(brief.eventDate);
  const time = formatTime(brief.eventTime);

  const hook = hooks[version % hooks.length];
  const action = actions[version % actions.length];
  const detail = details[version % details.length];
  const reminder = reminders[version % reminders.length];

  if (channelId === "google_search") {
    return {
      headline1: writeHeadline(program, eventType, 30),
      headline2: "Connected University",
      headline3: `${action}: ${date}`,
      description1: `${hook} Join us on ${date} at ${time}.`,
      description2: detail,
    };
  }

  if (channelId === "linkedin") {
    return {
      headline: shorten(brief.title, 70),
      text: `${hook} Join our ${program} ${eventType} on ${date} at ${time}. ${action}.`,
    };
  }

  if (channelId === "meta") {
    return {
      headline: writeHeadline(program, eventType, 27),
      text: `${hook} Join our ${eventType} on ${date}. ${detail}`,
    };
  }

  if (channelId === "retargeting") {
    return {
      shortHeadline: reminder,
      longHeadline: `Take another look at the ${program} at Connected University`,
      description: `Join our ${eventType} on ${date} at ${time}. ${action}.`,
    };
  }

  if (channelId === "email") {
    return {
      subject: shorten(`You are invited: ${brief.title}`, 60),
      body: `Hi there,

${hook}

Join us for "${brief.title}", our ${eventType} about the ${program} at Connected University.

Date: ${date}
Time: ${time}

${detail}

${action}: https://connected.example.edu/register

Connected University

You got this email because you asked us for information. Unsubscribe any time.`,
    };
  }

  // organic social
  return {
    post: `${hook}

${brief.title}
${date} at ${time}

${detail}

${action}, the link is in our bio.

#ConnectedUniversity`,
  };
}

function writeLandingPage(brief, version) {
  const date = formatDate(brief.eventDate);
  const time = formatTime(brief.eventTime);
  const start = version % 3;

  return {
    headline: brief.title,
    subheadline: `${brief.program} ${brief.eventType} on ${date} at ${time}`,
    about: `${hooks[start]} ${details[start]} This event is for: ${brief.audience}.`,
    points: pagePoints.slice(start, start + 3),
    buttonText: actions[start],
  };
}

function writeForm(brief, version) {
  const question = formQuestions[version % formQuestions.length];

  return {
    title: `Register for our ${brief.program} ${brief.eventType}`,
    fields: [
      { name: "fullName", type: "text", label: "Full name", required: true },
      { name: "email", type: "email", label: "Email", required: true },
      { name: "phone", type: "tel", label: "Phone number", required: false },
      { ...question, type: "text", required: false },
      {
        name: "emailConsent",
        type: "checkbox",
        label:
          "I agree to receive emails from Connected University about this event",
        required: true,
      },
    ],
    buttonText: actions[version % actions.length],
  };
}

// assets is a list of { type, channelId, version }
// returns the same list, but every asset also has its content
async function writeAssets(brief, assets) {
  return assets.map((asset) => {
    let content;
    if (asset.type === "landing_page") {
      content = writeLandingPage(brief, asset.version);
    } else if (asset.type === "registration_form") {
      content = writeForm(brief, asset.version);
    } else {
      content = writeAd(brief, asset.channelId, asset.version);
    }
    return { ...asset, content, writtenBy: "template" };
  });
}

module.exports = { writeReasons, writeAssets };
