const { maya, sam, loginAs } = require("./helpers");
const db = require("../src/config/db");
const setupDb = require("../src/config/setupDb");
const { changeStatus } = require("../src/models/campaign");

const url = "/api/planner/campaigns";
const nextYear = new Date().getFullYear() + 1;

const brief = {
  eventType: "Webinar",
  program: "Online MBA",
  title: "Is an MBA right for you?",
  eventDate: `${nextYear}-01-14`,
  eventTime: "18:30",
  audience: "Working professionals",
  registrationGoal: 35,
  paidBudget: 4000,
};

let browser; // maya is logged in here

beforeAll(async () => {
  await setupDb();
  browser = await loginAs(maya);
});

afterAll(async () => {
  await db.close();
});

// these functions do the first steps, so each test can start where it needs

async function createCampaign() {
  const res = await browser.post(url).send(brief);
  return res.body;
}

function selectChannel(campaign, channelId, budget) {
  return browser
    .put(`${url}/${campaign.id}/options/${channelId}`)
    .send({ selected: true, budget });
}

// has 4 assets: google ad, organic post, landing page and form
async function createDrafts() {
  const campaign = await createCampaign();
  await selectChannel(campaign, "google_search", 900);
  await selectChannel(campaign, "organic_social", 0);
  const res = await browser.post(`${url}/${campaign.id}/approve-plan`);
  return res.body;
}

function editAsset(campaign, asset, changes) {
  return browser
    .put(`${url}/${campaign.id}/assets/${asset.id}`)
    .send({ content: { ...asset.content, ...changes } });
}

function approveAsset(campaign, asset) {
  return browser.post(`${url}/${campaign.id}/assets/${asset.id}/approve`);
}

async function approveAllAssets(campaign) {
  for (const asset of campaign.assets) {
    await approveAsset(campaign, asset);
  }
}

function launch(campaign, body) {
  return browser.post(`${url}/${campaign.id}/launch`).send(body);
}

describe("brief and recommendations", () => {
  test("a brief gives 4 to 6 channels inside the paid budget", async () => {
    const res = await browser.post(url).send(brief);
    const options = res.body.options;

    expect(res.status).toBe(201);
    expect(options.length).toBeGreaterThanOrEqual(4);
    expect(options.length).toBeLessThanOrEqual(6);

    let total = 0;
    for (const option of options) {
      expect(option.audience).toBeTruthy();
      expect(option.reason).toBeTruthy();
      total += option.budget;
    }
    expect(total).toBeLessThanOrEqual(brief.paidBudget);
  });

  test("linkedin is skipped for school students", async () => {
    const res = await browser.post(url).send({
      ...brief,
      program: "BSc Biology",
      audience: "High school students",
    });
    const channelIds = res.body.options.map((option) => option.channelId);

    expect(channelIds).toContain("meta");
    expect(channelIds).not.toContain("linkedin");
  });

  const wrongBriefs = [
    ["no title", { title: " " }],
    ["unknown event type", { eventType: "Party" }],
    ["date in the past", { eventDate: "2020-01-14" }],
    ["date that does not exist", { eventDate: `${nextYear}-02-31` }],
    ["wrong time", { eventTime: "25:00" }],
    ["time is a list", { eventTime: ["18:30"] }],
    ["goal is 0", { registrationGoal: 0 }],
    ["negative budget", { paidBudget: -1 }],
  ];

  test.each(wrongBriefs)("does not accept a brief: %s", async (_, change) => {
    const res = await browser.post(url).send({ ...brief, ...change });
    expect(res.status).toBe(400);
  });

  test("spaces around a text are not saved", async () => {
    const res = await browser
      .post(url)
      .send({ ...brief, audience: " Working professionals " });

    expect(res.body.audience).toBe("Working professionals");
  });

  test("the campaign is saved and can be opened again", async () => {
    const campaign = await createCampaign();
    const res = await browser.get(`${url}/${campaign.id}`);

    expect(res.body).toEqual(campaign);
    expect(res.body.eventDate).toBe(brief.eventDate);
    expect(res.body.eventTime).toBe("18:30");
  });

  test("a wrong campaign id gives 404", async () => {
    expect((await browser.get(`${url}/99999`)).status).toBe(404);
    expect((await browser.get(`${url}/abc`)).status).toBe(404);
  });
});

describe("plan", () => {
  test("the total is compared with the goal and the budget", async () => {
    const campaign = await createCampaign();
    expect(campaign.total.totalRegistrations).toBe(0);

    await selectChannel(campaign, "google_search", 900); // 20
    const res = await selectChannel(campaign, "organic_social", 0); // 15

    expect(res.body.total).toEqual({
      totalBudget: 900,
      totalRegistrations: 35,
      goalReached: true,
      overBudget: false,
    });
  });

  test("a wrong budget is not saved", async () => {
    const campaign = await createCampaign();
    const res = await selectChannel(campaign, "meta", -50);
    expect(res.status).toBe(400);
  });

  test("can't be approved without a channel", async () => {
    const campaign = await createCampaign();
    const res = await browser.post(`${url}/${campaign.id}/approve-plan`);
    expect(res.status).toBe(400);
  });

  test("can't be approved if a paid channel has no budget", async () => {
    const campaign = await createCampaign();
    await selectChannel(campaign, "meta", 0);
    const res = await browser.post(`${url}/${campaign.id}/approve-plan`);
    expect(res.status).toBe(400);
  });

  test("can't be approved if it is over the paid budget", async () => {
    const campaign = await createCampaign();
    await selectChannel(campaign, "meta", 4001);
    const res = await browser.post(`${url}/${campaign.id}/approve-plan`);
    expect(res.status).toBe(400);
  });

  test("approval makes one ad per channel, a landing page and a form", async () => {
    const campaign = await createDrafts();
    const names = campaign.assets.map((asset) => asset.name);

    expect(campaign.status).toBe("drafts");
    expect(names).toEqual([
      "Google Search Ads",
      "Organic Social Media",
      "Landing page",
      "Registration form",
    ]);
    for (const asset of campaign.assets) {
      expect(asset.status).toBe("draft");
      expect(asset.errors).toEqual([]);
    }
  });

  test("can't be changed or approved again after approval", async () => {
    const campaign = await createDrafts();
    const change = await selectChannel(campaign, "meta", 500);
    const approve = await browser.post(`${url}/${campaign.id}/approve-plan`);

    expect(change.status).toBe(409);
    expect(approve.status).toBe(409);
  });

  // on a double click both requests can pass the first check,
  // so the database should say yes to only one of them
  test("the status can be changed only once", async () => {
    const campaign = await createCampaign();

    expect(await changeStatus(campaign.id, "plan", "drafts")).toBe(true);
    expect(await changeStatus(campaign.id, "plan", "drafts")).toBe(false);
  });
});

describe("assets", () => {
  test("an ad with a long headline can't be approved until it is fixed", async () => {
    const campaign = await createDrafts();
    const ad = campaign.assets[0];

    await editAsset(campaign, ad, { headline1: "a".repeat(31) });
    const blocked = await approveAsset(campaign, ad);
    expect(blocked.status).toBe(400);
    expect(blocked.body.errors).toEqual([
      "Headline 1 has 31 characters, the limit is 30",
    ]);

    await editAsset(campaign, ad, { headline1: "a".repeat(30) });
    const approved = await approveAsset(campaign, ad);
    expect(approved.status).toBe(200);
    expect(approved.body.assets[0].status).toBe("approved");
  });

  test("a landing page with a promise can't be approved", async () => {
    const campaign = await createDrafts();
    const page = campaign.assets[2];

    await editAsset(campaign, page, { headline: "Guaranteed admission" });
    expect((await approveAsset(campaign, page)).status).toBe(400);
  });

  test("a form without email consent can't be approved", async () => {
    const campaign = await createDrafts();
    const form = campaign.assets[3];
    const fields = form.content.fields.filter((f) => f.name !== "emailConsent");

    await editAsset(campaign, form, { fields });
    expect((await approveAsset(campaign, form)).status).toBe(400);
  });

  test("an asset can't be approved twice", async () => {
    const campaign = await createDrafts();
    const ad = campaign.assets[0];

    expect((await approveAsset(campaign, ad)).status).toBe(200);
    expect((await approveAsset(campaign, ad)).status).toBe(409);
  });

  test("editing an approved asset removes the approval", async () => {
    const campaign = await createDrafts();
    const ad = campaign.assets[0];
    await approveAsset(campaign, ad);

    // saving without any change keeps the approval
    const same = await editAsset(campaign, ad, {});
    expect(same.body.assets[0].status).toBe("approved");

    const edited = await editAsset(campaign, ad, { headline1: "New headline" });
    expect(edited.body.assets[0].status).toBe("draft");
    expect(edited.body.assets[0].writtenBy).toBe("Maya");
  });

  test("regenerate writes a new text and removes the approval", async () => {
    const campaign = await createDrafts();

    for (const asset of campaign.assets) {
      await approveAsset(campaign, asset);
      const res = await browser.post(
        `${url}/${campaign.id}/assets/${asset.id}/regenerate`,
      );
      const newAsset = res.body.assets.find((item) => item.id === asset.id);

      expect(newAsset.content).not.toEqual(asset.content);
      expect(newAsset.status).toBe("draft");
      expect(newAsset.errors).toEqual([]);
    }
  });

  test("content with missing parts is not saved", async () => {
    const campaign = await createDrafts();
    const [ad, , page, form] = campaign.assets;

    const responses = [
      await editAsset(campaign, ad, { headline1: "" }),
      await editAsset(campaign, page, { points: "not a list" }),
      await editAsset(campaign, form, { fields: [{ name: "email" }] }),
      await browser.put(`${url}/${campaign.id}/assets/${ad.id}`).send({}),
    ];
    for (const res of responses) {
      expect(res.status).toBe(400);
    }
  });

  test("an asset of another campaign can't be opened", async () => {
    const first = await createDrafts();
    const second = await createDrafts();
    const res = await approveAsset(first, second.assets[0]);
    expect(res.status).toBe(404);
  });
});

describe("launch", () => {
  test("is blocked before the plan is approved", async () => {
    const campaign = await createCampaign();
    const res = await launch(campaign, { confirm: true });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Please approve the plan first");
  });

  test("is blocked if even one asset is not approved", async () => {
    const campaign = await createDrafts();
    await approveAllAssets(campaign);
    await editAsset(campaign, campaign.assets[2], { headline: "New title" });

    const res = await launch(campaign, { confirm: true });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Please approve these first: Landing page");
  });

  test("is blocked if a draft is missing", async () => {
    const campaign = await createDrafts();
    await approveAllAssets(campaign);

    const form = campaign.assets[3];
    await db.query("DELETE FROM assets WHERE id = $1", [form.id]);

    const res = await launch(campaign, { confirm: true });
    expect(res.status).toBe(409);
  });

  test("checks the text again, even if it was approved", async () => {
    const campaign = await createDrafts();
    await approveAllAssets(campaign);

    // change the text directly in the database
    const badText = { ...campaign.assets[1].content, post: "Guaranteed job" };
    await db.query("UPDATE assets SET content = $1 WHERE id = $2", [
      JSON.stringify(badText),
      campaign.assets[1].id,
    ]);

    const res = await launch(campaign, { confirm: true });
    expect(res.status).toBe(409);
  });

  test("needs a confirmation", async () => {
    const campaign = await createDrafts();
    await approveAllAssets(campaign);

    expect((await launch(campaign, {})).status).toBe(400);

    const res = await launch(campaign, { confirm: true });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("launched");
  });

  test("nothing can be changed after the launch", async () => {
    const campaign = await createDrafts();
    await approveAllAssets(campaign);
    await launch(campaign, { confirm: true });

    const ad = campaign.assets[0];
    const edit = await editAsset(campaign, ad, { headline1: "New headline" });
    const launchAgain = await launch(campaign, { confirm: true });

    expect(edit.status).toBe(409);
    expect(launchAgain.status).toBe(409);
  });
});

describe("while the LLM is writing", () => {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // this LLM fails after 300 ms, and then the templates are used
  function useSlowLlm() {
    process.env.LLM_API_KEY = "test-key";
    jest.spyOn(console, "log").mockImplementation(() => {});
    global.fetch = async () => {
      await wait(300);
      throw new Error("too slow");
    };
  }

  afterEach(() => {
    delete process.env.LLM_API_KEY;
  });

  test("the plan can't be changed or launched", async () => {
    const campaign = await createCampaign();
    await selectChannel(campaign, "google_search", 900);
    useSlowLlm();

    // then() sends the request, but we don't wait for the answer yet
    const approval = browser
      .post(`${url}/${campaign.id}/approve-plan`)
      .then((res) => res);
    await wait(100);

    const change = await selectChannel(campaign, "google_search", 99999);
    const early = await launch(campaign, { confirm: true });
    expect(change.status).toBe(409);
    expect(early.status).toBe(409);

    const res = await approval;
    expect(res.status).toBe(200);
    expect(res.body.total.totalBudget).toBe(900);
  });

  test("a new text is not saved if the campaign goes live first", async () => {
    const campaign = await createDrafts();
    const ad = campaign.assets[0];
    await approveAllAssets(campaign);
    useSlowLlm();

    const regenerate = browser
      .post(`${url}/${campaign.id}/assets/${ad.id}/regenerate`)
      .then((res) => res);
    await wait(100);

    expect((await launch(campaign, { confirm: true })).status).toBe(200);
    expect((await regenerate).status).toBe(409);

    const res = await browser.get(`${url}/${campaign.id}`);
    expect(res.body.assets[0].content).toEqual(ad.content);
    expect(res.body.assets[0].status).toBe("approved");
  });
});

describe("audit log and roles", () => {
  test("saves who did what, what changed and when", async () => {
    const campaign = await createDrafts();
    const ad = campaign.assets[0];

    await editAsset(campaign, ad, { headline1: "New headline" });
    await approveAllAssets(campaign);
    const res = await launch(campaign, { confirm: true });

    // the newest log comes first, so reverse it to read it like a story
    const logs = res.body.logs.reverse();
    expect(logs.map((log) => log.action)).toEqual([
      "Created the campaign",
      "Changed Google Search Ads in the plan",
      "Changed Organic Social Media in the plan",
      "Approved the plan",
      "Edited Google Search Ads",
      "Approved Google Search Ads",
      "Approved Organic Social Media",
      "Approved Landing page",
      "Approved Registration form",
      "Launched the campaign",
    ]);

    expect(logs[1].details).toContain("Selected: no -> yes");

    const editLog = logs[4];
    expect(editLog.userName).toBe("Maya");
    expect(editLog.createdAt).toBeTruthy();
    expect(editLog.details).toBe(
      'Headline 1: "Online MBA Webinar" -> "New headline"',
    );
  });

  test("a change in the form is easy to read in the log", async () => {
    const campaign = await createDrafts();
    const form = campaign.assets[3];

    const res = await editAsset(campaign, form, {
      fields: [
        { name: "email", type: "email", label: "Email", required: true },
        { name: "phone", type: "tel", label: "Phone", required: false },
      ],
    });

    const { details } = res.body.logs[0];
    expect(details).toContain("(checkbox, required) -> Email");
    expect(details).toContain("Email (email, required), Phone (tel, optional)");
    expect(details).not.toContain("{");
  });

  test("admissions advisor gets 403 on every action", async () => {
    const campaign = await createDrafts();
    const samBrowser = await loginAs(sam);
    const campaignUrl = `${url}/${campaign.id}`;
    const assetUrl = `${campaignUrl}/assets/${campaign.assets[0].id}`;

    const responses = [
      await samBrowser.get(url),
      await samBrowser.post(url).send(brief),
      await samBrowser.get(campaignUrl),
      await samBrowser.put(`${campaignUrl}/options/meta`).send({}),
      await samBrowser.post(`${campaignUrl}/approve-plan`),
      await samBrowser.put(assetUrl).send({}),
      await samBrowser.post(`${assetUrl}/regenerate`),
      await samBrowser.post(`${assetUrl}/approve`),
      await samBrowser.post(`${campaignUrl}/launch`).send({ confirm: true }),
    ];
    for (const res of responses) {
      expect(res.status).toBe(403);
    }
  });
});
