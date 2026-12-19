// all database queries for campaigns are in this file

const db = require("../config/db");
const channels = require("../config/channels");
const { getRegistrations, getPlanTotal } = require("../utils/budget");
const { checkAsset } = require("../utils/checks");

async function getAllCampaigns() {
  const result = await db.query(
    `SELECT id, title, program, status,
       TO_CHAR(event_date, 'YYYY-MM-DD') AS "eventDate"
     FROM campaigns
     ORDER BY id DESC`,
  );
  return result.rows;
}

async function getOptions(campaignId) {
  const result = await db.query(
    `SELECT channel_id AS "channelId", audience, reason, budget, selected
     FROM campaign_options
     WHERE campaign_id = $1
     ORDER BY id`,
    [campaignId],
  );

  for (const option of result.rows) {
    option.name = channels[option.channelId].name;
    option.registrations = getRegistrations(option.channelId, option.budget);
  }
  return result.rows;
}

async function getAssets(campaignId) {
  const result = await db.query(
    `SELECT id, type, channel_id AS "channelId", content, version, status,
       written_by AS "writtenBy"
     FROM assets
     WHERE campaign_id = $1
     ORDER BY id`,
    [campaignId],
  );

  for (const asset of result.rows) {
    if (asset.type === "landing_page") {
      asset.name = "Landing page";
    } else if (asset.type === "registration_form") {
      asset.name = "Registration form";
    } else {
      asset.name = channels[asset.channelId].name;
    }
    asset.errors = checkAsset(asset);
  }
  return result.rows;
}

async function getLogs(campaignId) {
  const result = await db.query(
    `SELECT audit_logs.id, users.name AS "userName", action, details,
       audit_logs.created_at AS "createdAt"
     FROM audit_logs
     JOIN users ON users.id = audit_logs.user_id
     WHERE campaign_id = $1
     ORDER BY audit_logs.id DESC`,
    [campaignId],
  );
  return result.rows;
}

// returns the campaign with everything the screen needs
async function getCampaign(id) {
  const result = await db.query(
    `SELECT id, status, program, title, audience,
       event_type AS "eventType",
       TO_CHAR(event_date, 'YYYY-MM-DD') AS "eventDate",
       TO_CHAR(event_time, 'HH24:MI') AS "eventTime",
       registration_goal AS "registrationGoal",
       paid_budget AS "paidBudget"
     FROM campaigns
     WHERE id = $1`,
    [id],
  );
  const campaign = result.rows[0];

  if (!campaign) {
    return null;
  }

  campaign.options = await getOptions(id);
  campaign.assets = await getAssets(id);
  campaign.logs = await getLogs(id);

  const selected = campaign.options.filter((option) => option.selected);
  campaign.total = getPlanTotal(
    selected,
    campaign.registrationGoal,
    campaign.paidBudget,
  );

  return campaign;
}

async function createCampaign(brief, options, userId) {
  const result = await db.query(
    `INSERT INTO campaigns (event_type, program, title, event_date, event_time,
       audience, registration_goal, paid_budget, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id`,
    [
      brief.eventType,
      brief.program,
      brief.title,
      brief.eventDate,
      brief.eventTime,
      brief.audience,
      brief.registrationGoal,
      brief.paidBudget,
      userId,
    ],
  );
  const campaignId = result.rows[0].id;

  for (const option of options) {
    await db.query(
      `INSERT INTO campaign_options (campaign_id, channel_id, audience, reason, budget)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        campaignId,
        option.channelId,
        option.audience,
        option.reason,
        option.budget,
      ],
    );
  }

  return campaignId;
}

async function updateOption(campaignId, channelId, selected, budget) {
  await db.query(
    `UPDATE campaign_options SET selected = $1, budget = $2
     WHERE campaign_id = $3 AND channel_id = $4`,
    [selected, budget, campaignId, channelId],
  );
}

// moves the campaign to the next step
// returns false if another request has already done it, like a double click
async function changeStatus(campaignId, oldStatus, newStatus) {
  const result = await db.query(
    `UPDATE campaigns SET status = $1
     WHERE id = $2 AND status = $3
     RETURNING id`,
    [newStatus, campaignId, oldStatus],
  );
  return result.rows.length === 1;
}

async function createAsset(campaignId, asset) {
  await db.query(
    `INSERT INTO assets (campaign_id, type, channel_id, content, version, written_by)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      campaignId,
      asset.type,
      asset.channelId || null,
      JSON.stringify(asset.content),
      asset.version,
      asset.writtenBy,
    ],
  );
}

// new content is not approved by anyone yet, so it goes back to draft
// returns false if the campaign went live while the LLM was writing
async function updateAsset(asset) {
  const result = await db.query(
    `UPDATE assets
     SET content = $1, version = $2, written_by = $3, status = 'draft'
     FROM campaigns
     WHERE assets.id = $4
       AND campaigns.id = assets.campaign_id
       AND campaigns.status = 'drafts'
     RETURNING assets.id`,
    [JSON.stringify(asset.content), asset.version, asset.writtenBy, asset.id],
  );
  return result.rows.length === 1;
}

async function approveAsset(assetId) {
  await db.query("UPDATE assets SET status = 'approved' WHERE id = $1", [
    assetId,
  ]);
}

async function addLog(campaignId, userId, action, details) {
  await db.query(
    `INSERT INTO audit_logs (campaign_id, user_id, action, details)
     VALUES ($1, $2, $3, $4)`,
    [campaignId, userId, action, details],
  );
}

module.exports = {
  getAllCampaigns,
  getCampaign,
  createCampaign,
  updateOption,
  changeStatus,
  createAsset,
  updateAsset,
  approveAsset,
  addLog,
};
