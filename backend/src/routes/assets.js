// step 4: edit, regenerate and approve the ads, landing page and form

const express = require("express");
const {
  getCampaign,
  updateAsset,
  approveAsset,
  addLog,
} = require("../models/campaign");
const { writeAssets } = require("../generators");
const { checkContent } = require("../utils/validate");
const describeChanges = require("../utils/describeChanges");
const { loadCampaign, loadAsset } = require("../middleware/campaign");

const router = express.Router();

// these two run before every route in this file
router.use("/:id/assets/:assetId", loadCampaign, loadAsset);

router.put("/:id/assets/:assetId", async (req, res) => {
  const { campaign, asset } = req;
  const { content } = req.body || {};
  const error = checkContent(asset, content);

  if (error) {
    return res.status(400).json({ message: error });
  }

  // an edit removes the old approval, but only if something changed
  const changes = describeChanges(asset.content, content);
  if (changes) {
    const newAsset = { ...asset, content, writtenBy: req.user.name };

    if (!(await updateAsset(newAsset))) {
      return res.status(409).json({ message: "The campaign is already live" });
    }
    await addLog(campaign.id, req.user.id, `Edited ${asset.name}`, changes);
  }

  res.json(await getCampaign(campaign.id));
});

router.post("/:id/assets/:assetId/regenerate", async (req, res) => {
  const { campaign, asset } = req;
  const [newAsset] = await writeAssets(campaign, [
    { ...asset, version: asset.version + 1 },
  ]);

  // the LLM can take a few seconds, so maybe the campaign is live by now
  if (!(await updateAsset(newAsset))) {
    return res.status(409).json({ message: "The campaign is already live" });
  }

  await addLog(
    campaign.id,
    req.user.id,
    `Regenerated ${asset.name}`,
    describeChanges(asset.content, newAsset.content),
  );

  res.json(await getCampaign(campaign.id));
});

router.post("/:id/assets/:assetId/approve", async (req, res) => {
  const { campaign, asset } = req;

  if (asset.status === "approved") {
    return res.status(409).json({ message: "This is already approved" });
  }

  if (asset.errors.length > 0) {
    return res.status(400).json({
      message: "Please fix these problems before approving",
      errors: asset.errors,
    });
  }

  await approveAsset(asset.id);
  await addLog(campaign.id, req.user.id, `Approved ${asset.name}`, "");

  res.json(await getCampaign(campaign.id));
});

module.exports = router;
