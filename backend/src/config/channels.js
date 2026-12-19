// cpr = cost per registration (values are from the reference guide)
// limits = maximum characters allowed in each text of the ad

const channels = {
  google_search: {
    name: "Google Search Ads",
    cpr: 45,
    // google needs at least 3 headlines and 2 descriptions
    limits: {
      headline1: 30,
      headline2: 30,
      headline3: 30,
      description1: 90,
      description2: 90,
    },
  },
  linkedin: {
    name: "LinkedIn Ads",
    cpr: 55,
    limits: { headline: 70, text: 150 },
  },
  meta: {
    name: "Meta Ads (Facebook/Instagram)",
    cpr: 28,
    limits: { headline: 27, text: 150 },
  },
  retargeting: {
    name: "Retargeting",
    cpr: 18,
    limits: { shortHeadline: 30, longHeadline: 90, description: 90 },
  },
  email: {
    name: "Email Marketing",
    cpr: 2,
    limits: { subject: 60, body: 2000 },
  },
  organic_social: {
    name: "Organic Social Media",
    cpr: 0, // posting is free, so we use a fixed number
    fixedRegistrations: 15,
    limits: { post: 2200 },
  },
};

module.exports = channels;
