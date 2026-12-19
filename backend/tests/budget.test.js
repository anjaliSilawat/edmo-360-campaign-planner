const { getRegistrations, getPlanTotal } = require("../src/utils/budget");

describe("getRegistrations", () => {
  test("divides budget by cpr and rounds down", () => {
    expect(getRegistrations("google_search", 900)).toBe(20);
    expect(getRegistrations("linkedin", 550)).toBe(10);
    expect(getRegistrations("meta", 1000)).toBe(35); // 35.71
    expect(getRegistrations("retargeting", 500)).toBe(27); // 27.77
    expect(getRegistrations("email", 101)).toBe(50); // 50.5
  });

  test("organic social is free and always gives 15", () => {
    expect(getRegistrations("organic_social", 0)).toBe(15);
  });

  test("throws an error if the budget is wrong", () => {
    expect(() => getRegistrations("meta", -1)).toThrow();
    expect(() => getRegistrations("meta", 99.5)).toThrow();
    expect(() => getRegistrations("meta", "900")).toThrow();
    expect(() => getRegistrations("organic_social", 100)).toThrow();
  });

  test("throws an error if the channel does not exist", () => {
    expect(() => getRegistrations("tiktok", 100)).toThrow("Channel not found");
  });
});

describe("getPlanTotal", () => {
  test("adds the budget and registrations of all channels", () => {
    const selectedChannels = [
      { channelId: "google_search", budget: 900 }, // 20
      { channelId: "meta", budget: 700 }, // 25
      { channelId: "organic_social", budget: 0 }, // 15
    ];
    const total = getPlanTotal(selectedChannels, 60, 1600);

    expect(total.totalBudget).toBe(1600);
    expect(total.totalRegistrations).toBe(60);
    expect(total.goalReached).toBe(true);
    expect(total.overBudget).toBe(false);
  });

  test("tells if the goal is missed or the budget is crossed", () => {
    const total = getPlanTotal(
      [{ channelId: "linkedin", budget: 1601 }],
      60,
      1600,
    );

    expect(total.goalReached).toBe(false);
    expect(total.overBudget).toBe(true);
  });
});
