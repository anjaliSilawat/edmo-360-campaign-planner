// the routes use this file, so they don't need to know who writes the texts
// the LLM is tried first, and the templates are used when it can't help

const templateGenerator = require("./templateGenerator");
const llmGenerator = require("./llmGenerator");
const { checkAsset } = require("../utils/checks");
const { checkContent, isText } = require("../utils/validate");

// gives an empty list if there is no key or if the LLM has a problem
async function tryLlm(write) {
  if (!process.env.LLM_API_KEY) {
    return [];
  }

  try {
    return await write();
  } catch (error) {
    console.log("Using the templates because", error.message);
    return [];
  }
}

// the user can't edit the reasons, so a very long one is not accepted
function isShortText(value) {
  return isText(value) && value.length <= 200;
}

async function writeReasons(brief, options) {
  const fromTemplate = await templateGenerator.writeReasons(brief, options);
  const fromLlm = await tryLlm(() => llmGenerator.writeReasons(brief, options));

  return fromTemplate.map((option, i) => {
    const llmOption = fromLlm[i];
    if (
      llmOption &&
      isShortText(llmOption.audience) &&
      isShortText(llmOption.reason)
    ) {
      return llmOption;
    }
    return option;
  });
}

async function writeAssets(brief, assets) {
  const fromTemplate = await templateGenerator.writeAssets(brief, assets);
  const fromLlm = await tryLlm(() => llmGenerator.writeAssets(brief, assets));

  return fromTemplate.map((asset, i) => {
    const llmAsset = fromLlm[i];
    // the LLM has to pass the same checks as a user
    if (
      llmAsset &&
      checkContent(llmAsset, llmAsset.content) === null &&
      checkAsset(llmAsset).length === 0
    ) {
      return llmAsset;
    }
    return asset;
  });
}

module.exports = { writeReasons, writeAssets };
