const { getCampaign } = require("../models/campaign");

// finds the campaign from the id in the url
async function loadCampaign(req, res, next) {
  const id = req.params.id;

  // the id should only have digits, otherwise the database gives an error
  if (/^\d{1,9}$/.test(id)) {
    req.campaign = await getCampaign(id);
  }

  if (!req.campaign) {
    return res.status(404).json({ message: "Campaign not found" });
  }

  next();
}

// finds the asset inside the campaign, use it after loadCampaign
function loadAsset(req, res, next) {
  const assetId = Number(req.params.assetId);
  req.asset = req.campaign.assets.find((asset) => asset.id === assetId);

  if (!req.asset) {
    return res.status(404).json({ message: "Asset not found" });
  }

  if (req.campaign.status === "launched") {
    return res
      .status(409)
      .json({ message: "The campaign is already live, it can't be changed" });
  }

  next();
}

module.exports = { loadCampaign, loadAsset };
