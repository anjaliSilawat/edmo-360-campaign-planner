const { checkAsset } = require("../src/utils/checks");

let ad;
let form;

// make a correct ad and form before every test
beforeEach(() => {
  ad = {
    type: "ad_copy",
    channelId: "google_search",
    content: {
      headline1: "Online MBA Info Session",
      headline2: "Connected University",
      headline3: "Join Live on January 14",
      description1: "Meet our faculty and ask your questions about the MBA.",
      description2: "A free 45 minute session for working professionals.",
    },
  };

  form = {
    type: "registration_form",
    content: {
      title: "Save your spot",
      fields: [
        { name: "email", type: "email", label: "Email", required: true },
        {
          name: "emailConsent",
          type: "checkbox",
          label: "I agree to receive emails",
          required: true,
        },
      ],
    },
  };
});

describe("character limits", () => {
  test("a correct ad has no errors", () => {
    expect(checkAsset(ad)).toEqual([]);
  });

  test("google headlines can have 30 characters but not 31", () => {
    for (const number of [1, 2, 3]) {
      const field = `headline${number}`;
      ad.content[field] = "a".repeat(30);
      expect(checkAsset(ad)).toEqual([]);

      ad.content[field] = "a".repeat(31);
      expect(checkAsset(ad)).toEqual([
        `Headline ${number} has 31 characters, the limit is 30`,
      ]);

      ad.content[field] = "Online MBA";
    }
  });

  test("google descriptions can have 90 characters but not 91", () => {
    for (const field of ["description1", "description2"]) {
      ad.content[field] = "a".repeat(90);
      expect(checkAsset(ad)).toEqual([]);

      ad.content[field] = "a".repeat(91);
      expect(checkAsset(ad)).toHaveLength(1);

      ad.content[field] = "Meet our faculty.";
    }
  });

  test("linkedin has its own limit of 70 for the headline", () => {
    ad.channelId = "linkedin";
    ad.content = { headline: "a".repeat(70), text: "Meet our faculty." };
    expect(checkAsset(ad)).toEqual([]);

    ad.content.headline = "a".repeat(71);
    expect(checkAsset(ad)).toHaveLength(1);
  });

  test("an empty headline is not allowed", () => {
    ad.content.headline1 = "  ";
    expect(checkAsset(ad)).toEqual(["Headline 1 is empty"]);
  });
});

describe("banned promises", () => {
  const notAllowed = [
    "Guaranteed Admission",
    "GUARANTEED ADMISSIONS",
    "Your admission? Guaranteed.",
    "100% placement",
    "100 percent job placement",
    "Guaranteed outcomes",
    "We guarantee that you will find a job",
    "Guaranteed $90,000 salary",
    "Get a job or your money back",
    "You'll be admitted",
    "You will get a job",
  ];

  test.each(notAllowed)("does not allow: %s", (text) => {
    ad.content.description1 = text;
    expect(checkAsset(ad)).toHaveLength(1);
  });

  const allowed = [
    "Admission is not guaranteed",
    "Admission isn’t guaranteed",
    "We can't guarantee a job",
    "A 100% online MBA that fits around your job",
    "Ask us about admissions and careers",
  ];

  test.each(allowed)("allows: %s", (text) => {
    ad.content.description1 = text;
    expect(checkAsset(ad)).toEqual([]);
  });

  test("finds a promise split in two headlines", () => {
    ad.content.headline1 = "Guaranteed";
    ad.content.headline2 = "MBA Admission";
    expect(checkAsset(ad)).toHaveLength(1);
  });

  test("checks the landing page also", () => {
    const page = {
      type: "landing_page",
      content: { title: "Online MBA", points: ["Live Q&A", "Guaranteed job"] },
    };
    expect(checkAsset(page)).toHaveLength(1);
  });

  test("checks the registration form also", () => {
    form.content.title = "Apply for guaranteed admission";
    expect(checkAsset(form)).toHaveLength(1);
  });
});

describe("email consent", () => {
  test("a form with a required consent checkbox has no errors", () => {
    expect(checkAsset(form)).toEqual([]);
  });

  test("consent field is missing", () => {
    form.content.fields.pop();
    expect(checkAsset(form)).toHaveLength(1);
  });

  test("consent is there but not required", () => {
    form.content.fields[1].required = false;
    expect(checkAsset(form)).toHaveLength(1);
  });

  test("consent is not a checkbox", () => {
    form.content.fields[1].type = "text";
    expect(checkAsset(form)).toHaveLength(1);
  });
});
