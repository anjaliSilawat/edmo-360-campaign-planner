const express = require("express");
const channels = require("../config/channels");
const {
  getAllCampaigns,
  getCampaign,
  createCampaign,
  updateOption,
  changeStatus,
  createAsset,
  addLog,
} = require("../models/campaign");
const { writeReasons, writeAssets } = require("../generators");
const { getRegistrations, suggestChannels } = require("../utils/budget");
const { checkBrief } = require("../utils/validate");
const describeChanges = require("../utils/describeChanges");
const { loadCampaign } = require("../middleware/campaign");

const router = express.Router();

router.get("/", async (req, res) => {
  res.json(await getAllCampaigns());
});

router.get("/:id", loadCampaign, (req, res) => {
  res.json(req.campaign);
});

// step 1: save the brief and recommend channels
router.post("/", async (req, res) => {
  const brief = req.body || {};
  const error = checkBrief(brief);

  if (error) {
    return res.status(400).json({ message: error });
  }

  // "students " would give "This event is for: students ."
  for (const field of ["program", "title", "audience"]) {
    brief[field] = brief[field].trim();
  }

  const options = await writeReasons(brief, suggestChannels(brief));
  const id = await createCampaign(brief, options, req.user.id);
  await addLog(id, req.user.id, "Created the campaign", "");

  res.status(201).json(await getCampaign(id));
});

// step 2: the user picks a channel or changes its budget
router.put("/:id/options/:channelId", loadCampaign, async (req, res) => {
  const campaign = req.campaign;
  const { selected, budget } = req.body || {};
  const option = campaign.options.find(
    (item) => item.channelId === req.params.channelId,
  );

  if (!option) {
    return res.status(404).json({ message: "Channel not found" });
  }

  if (campaign.status !== "plan") {
    return res.status(409).json({ message: "The plan is already approved" });
  }

  if (typeof selected !== "boolean") {
    return res
      .status(400)
      .json({ message: "selected should be true or false" });
  }

  // this gives an error if the budget is wrong
  try {
    getRegistrations(option.channelId, budget);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }

  const changes = describeChanges(option, { selected, budget });
  if (changes) {
    await updateOption(campaign.id, option.channelId, selected, budget);
    await addLog(
      campaign.id,
      req.user.id,
      `Changed ${option.name} in the plan`,
      changes,
    );
  }

  res.json(await getCampaign(campaign.id));
});

// step 3: approve the plan and write the drafts
router.post("/:id/approve-plan", loadCampaign, async (req, res) => {
  const campaign = req.campaign;
  const selected = campaign.options.filter((option) => option.selected);

  if (campaign.status !== "plan") {
    return res.status(409).json({ message: "The plan is already approved" });
  }

  if (selected.length === 0) {
    return res.status(400).json({ message: "Please select a channel first" });
  }

  for (const option of selected) {
    if (option.budget === 0 && channels[option.channelId].cpr > 0) {
      return res
        .status(400)
        .json({ message: `Please add a budget for ${option.name}` });
    }
  }

  if (campaign.total.overBudget) {
    return res
      .status(400)
      .json({ message: "The plan costs more than the paid budget" });
  }

  // lock the plan first, because the LLM can take a few seconds
  // and nobody should change or approve it again in that time
  if (!(await changeStatus(campaign.id, "plan", "drafts"))) {
    return res.status(409).json({ message: "The plan is already approved" });
  }

  const approved = selected.map(
    (option) => `${option.name}: $${option.budget}`,
  );
  await addLog(
    campaign.id,
    req.user.id,
    "Approved the plan",
    approved.join(", "),
  );

  // one ad for each selected channel, one landing page and one form
  const assets = selected.map((option) => ({
    type: "ad_copy",
    channelId: option.channelId,
    version: 1,
  }));
  assets.push({ type: "landing_page", version: 1 });
  assets.push({ type: "registration_form", version: 1 });

  for (const asset of await writeAssets(campaign, assets)) {
    await createAsset(campaign.id, asset);
  }

  res.json(await getCampaign(campaign.id));
});

// step 5: launch (step 4 is in routes/assets.js)
router.post("/:id/launch", loadCampaign, async (req, res) => {
  const campaign = req.campaign;

  if (campaign.status === "plan") {
    return res.status(409).json({ message: "Please approve the plan first" });
  }

  if (campaign.status === "launched") {
    return res.status(409).json({ message: "The campaign is already live" });
  }

  // every selected channel has an ad, plus the landing page and the form
  const selected = campaign.options.filter((option) => option.selected);
  if (campaign.assets.length < selected.length + 2) {
    return res.status(409).json({ message: "The drafts are not ready yet" });
  }

  // errors are checked again here, even if the asset was approved before
  const notReady = campaign.assets.filter(
    (asset) => asset.status !== "approved" || asset.errors.length > 0,
  );

  if (notReady.length > 0) {
    const names = notReady.map((asset) => asset.name).join(", ");
    return res
      .status(409)
      .json({ message: `Please approve these first: ${names}` });
  }

  if (!req.body || req.body.confirm !== true) {
    return res.status(400).json({ message: "Please confirm the launch" });
  }

  if (!(await changeStatus(campaign.id, "drafts", "launched"))) {
    return res.status(409).json({ message: "The campaign is already live" });
  }

  // the launch is simulated, nothing is really sent to google or linkedin
  const live = campaign.assets.map((asset) => asset.name).join(", ");
  await addLog(campaign.id, req.user.id, "Launched the campaign", live);

  res.json(await getCampaign(campaign.id));
});

module.exports = router;
