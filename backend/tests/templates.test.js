const channels = require("../src/config/channels");
const { writeAssets } = require("../src/generators/templateGenerator");
const { checkAsset } = require("../src/utils/checks");

// long names, because they can easily cross the limits
const brief = {
  eventType: "Information Session",
  program: "Master of Science in Data Analytics and Artificial Intelligence",
  title: "Everything you want to know about studying with us ".repeat(2),
  eventDate: "2027-09-30",
  eventTime: "12:30",
  audience: "Working professionals",
};

test.each([1, 2, 3])(
  "all texts of version %i pass the checks",
  async (version) => {
    const assets = [
      { type: "landing_page", version },
      { type: "registration_form", version },
    ];
    for (const channelId in channels) {
      assets.push({ type: "ad_copy", channelId, version });
    }

    for (const asset of await writeAssets(brief, assets)) {
      expect(checkAsset(asset)).toEqual([]);
    }
  },
);

// a headline is never cut in a bad place, like "Bachelor of Nursing Open"
test.each([
  {
    program: "Online MBA",
    eventType: "Webinar",
    google: "Online MBA Webinar",
    meta: "Online MBA Webinar",
  },
  {
    program: "Bachelor of Nursing",
    eventType: "Open House",
    google: "Bachelor of Nursing Open House", // exactly 30
    meta: "Bachelor of Nursing", // only 27 are allowed
  },
  {
    program: "Master of Science in Computer Science",
    eventType: "Webinar",
    google: "MS in Computer Science Webinar",
    meta: "MS in Computer Science",
  },
  {
    program: "Graduate Certificate in Health Informatics",
    eventType: "Workshop",
    google: "Graduate Certificate in Health",
    meta: "Graduate Certificate",
  },
])("good headlines for $program", async (example) => {
  const { program, eventType } = example;
  const ads = await writeAssets({ ...brief, program, eventType }, [
    { type: "ad_copy", channelId: "google_search", version: 1 },
    { type: "ad_copy", channelId: "meta", version: 1 },
  ]);

  expect(ads[0].content.headline1).toBe(example.google);
  expect(ads[1].content.headline).toBe(example.meta);
});
