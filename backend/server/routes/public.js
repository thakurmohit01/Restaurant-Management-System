const router = require("express").Router();
const restaurant = require("../../config/restaurant");
const { publicMenu } = require("../lib/menu");
const { check } = require("../lib/access");
const { getCachedConfig } = require("../lib/configCache");
const { getPhoto } = require("../db/photos");
const { getTableCount } = require("../db/tables");

async function loadPublicConfig() {
  return getCachedConfig(async () => {
    const [tables, menu] = await Promise.all([getTableCount(), publicMenu()]);
    return {
      ...restaurant,
      tables,
      ...menu,
    };
  });
}

router.get("/health", (_req, res) => {
  res.json({ ok: true });
});

router.get("/config", async (_req, res) => {
  res
    .set("Cache-Control", "public, max-age=30, stale-while-revalidate=300")
    .json(await loadPublicConfig());
});

router.get("/photos/:id", async (req, res) => {
  check(/^[a-f0-9]{64}$/.test(req.params.id), "Unknown photo", 404);
  const bytes = await getPhoto(req.params.id);
  check(bytes, "Missing photo", 404);
  res
    .set("Cache-Control", "public, max-age=31536000, immutable")
    .type("image/jpeg")
    .send(Buffer.from(bytes));
});

router.loadPublicConfig = loadPublicConfig;

module.exports = router;
