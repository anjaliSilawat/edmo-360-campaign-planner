const { writeReasons, writeAssets } = require("../src/generators");

const brief = {
  eventType: "Webinar",
  program: "Online MBA",
  title: "Is an MBA right for you?",
  eventDate: "2027-01-14",
  eventTime: "18:30",
  audience: "Working professionals",
};

const assets = [
  { type: "ad_copy", channelId: "linkedin", version: 1 },
  { type: "ad_copy", channelId: "meta", version: 1 },
  { type: "landing_page", version: 1 },
  { type: "registration_form", version: 1 },
];

const goodAnswer = {
  linkedin: { headline: "AI headline", text: "AI text" },
  meta: { headline: "AI headline", text: "AI text" },
  landing_page: {
    headline: "AI headline",
    subheadline: "AI subheadline",
    about: "AI about",
    points: ["AI point"],
    buttonText: "Join",
  },
};

// replaces the real LLM, so the tests need no key and no internet
function fakeLlm(answer, status = 200) {
  const text = typeof answer === "string" ? answer : JSON.stringify(answer);

  global.fetch = jest.fn(async () => ({
    ok: status === 200,
    status: status,
    json: async () => ({ choices: [{ message: { content: text } }] }),
  }));
}

// returns who wrote each asset, in the same order as the list above
async function getWriters(list = assets) {
  const result = await writeAssets(brief, list);
  return result.map((asset) => asset.writtenBy);
}

beforeEach(() => {
  process.env.LLM_API_KEY = "test-key";
  jest.spyOn(console, "log").mockImplementation(() => {});
  // the tests don't really wait before a new try
  jest.spyOn(global, "setTimeout").mockImplementation((next) => next());
});

afterAll(() => {
  delete process.env.LLM_API_KEY;
});

test("without a key the templates are used and nothing is sent", async () => {
  delete process.env.LLM_API_KEY;
  fakeLlm(goodAnswer);

  const writers = await getWriters();
  expect(writers).toEqual(["template", "template", "template", "template"]);
  expect(fetch).not.toHaveBeenCalled();
});

test("the LLM writes everything except the form, in one request", async () => {
  fakeLlm(goodAnswer);

  const writers = await getWriters();
  expect(writers).toEqual(["AI", "AI", "AI", "template"]);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("the answer can have extra words around the JSON", async () => {
  fakeLlm("Here it is:\n```json\n" + JSON.stringify(goodAnswer) + "\n```");
  expect(await getWriters()).toEqual(["AI", "AI", "AI", "template"]);
});

test("a busy LLM is asked again", async () => {
  fakeLlm(goodAnswer);
  fetch.mockResolvedValueOnce({ ok: false, status: 503 }); // only the first answer

  expect(await getWriters()).toEqual(["AI", "AI", "AI", "template"]);
  expect(fetch).toHaveBeenCalledTimes(2);
});

describe("only the wrong text is replaced by the template", () => {
  const wrongTexts = [
    ["too long", { headline: "a".repeat(71), text: "AI text" }],
    ["a promise", { headline: "Guaranteed admission", text: "AI text" }],
    ["a missing field", { headline: "AI headline" }],
    ["a number", { headline: 5, text: "AI text" }],
    ["nothing", undefined],
  ];

  test.each(wrongTexts)("%s", async (_, linkedin) => {
    fakeLlm({ ...goodAnswer, linkedin });
    expect(await getWriters()).toEqual(["template", "AI", "AI", "template"]);
  });
});

describe("the templates are used when the LLM has a problem", () => {
  const allTemplates = ["template", "template", "template", "template"];

  test("it is still busy after three tries", async () => {
    fakeLlm(goodAnswer, 503);
    expect(await getWriters()).toEqual(allTemplates);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  test("the free limit is over, so asking again would not help", async () => {
    fakeLlm(goodAnswer, 429);
    expect(await getWriters()).toEqual(allTemplates);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("the answer is not JSON", async () => {
    fakeLlm("Sorry, I can't do that");
    expect(await getWriters()).toEqual(allTemplates);
  });

  test("no internet or no answer in time", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("timeout"));
    expect(await getWriters()).toEqual(allTemplates);
  });
});

test("regenerate tells the LLM which text to change", async () => {
  fakeLlm(goodAnswer);
  await writeAssets(brief, [
    { ...assets[0], content: { headline: "Old headline", text: "Old text" } },
  ]);

  const sent = fetch.mock.calls[0][1].body;
  expect(sent).toContain("Old headline");
});

test("the LLM writes the reasons but can't change the budget", async () => {
  const options = [
    { channelId: "linkedin", budget: 1200 },
    { channelId: "meta", budget: 720 },
    { channelId: "email", budget: 80 },
  ];
  fakeLlm({
    linkedin: { audience: "AI audience", reason: "AI reason", budget: 99999 },
    meta: { audience: "AI audience" }, // no reason
    email: { audience: "AI audience", reason: "a".repeat(201) }, // too long
  });

  const [linkedin, meta, email] = await writeReasons(brief, options);

  expect(linkedin).toEqual({
    channelId: "linkedin",
    budget: 1200,
    audience: "AI audience",
    reason: "AI reason",
  });
  // these two were not good, so they come from the templates
  expect(meta.audience).not.toBe("AI audience");
  expect(meta.reason).toBeTruthy();
  expect(email.audience).not.toBe("AI audience");
});
