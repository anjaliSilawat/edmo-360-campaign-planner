const express = require("express");
const channels = require("../config/channels");
const { eventTypes } = require("../utils/validate");
const campaignRoutes = require("./campaigns");
const assetRoutes = require("./assets");

const router = express.Router();

// all channels with their cpr and text limits
router.get("/channels", (req, res) => {
  res.json(channels);
});

router.get("/event-types", (req, res) => {
  res.json(eventTypes);
});

router.use("/campaigns", campaignRoutes);
router.use("/campaigns", assetRoutes);

module.exports = router;
