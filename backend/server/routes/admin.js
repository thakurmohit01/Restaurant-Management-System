const router = require("express").Router();
const {
  check,
  loginGuard,
  verifyPassword,
  cookieOptions,
  adminPassword,
  adminSessions,
} = require("../lib/access");
const { requireAdmin } = require("../middleware/auth");
const { getMenu, updateMenu } = require("../db/menu");
const { storePhoto } = require("../db/photos");
const { getTableCount, setTableCount } = require("../db/tables");
const { all } = require("../db/visits");
const { validateDetails } = require("../lib/menu");
const { waiting } = require("../lib/requests");
const receptionEvents = require("../lib/receptionEvents");

router.post("/manage/login", (req, res) => {
  const body =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
  const lockKey = "admin:" + req.ip;
  loginGuard.assertAllowed(lockKey);
  if (!verifyPassword(body.password, adminPassword)) {
    const { remaining } = loginGuard.recordFailure(lockKey);
    check(
      false,
      `Incorrect admin password (${remaining} ${remaining === 1 ? "attempt" : "attempts"} left)`,
    );
  }
  loginGuard.recordSuccess(lockKey);
  const id = adminSessions.create();
  res.cookie("manager", id, cookieOptions()).json(true);
});

router.use("/manage", requireAdmin);

router.post("/manage/logout", (req, res) => {
  adminSessions.delete(req.cookies.manager);
  res.clearCookie("manager", cookieOptions()).json(true);
});

router.get("/manage/menu", async (_req, res) => {
  const [menuData, tables] = await Promise.all([getMenu(), getTableCount()]);
  res.json({ ...menuData, tables });
});

router.post("/manage/tables", async (req, res) => {
  const body =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
  const { tables } = body;
  check(
    Number.isInteger(tables) && tables >= 1 && tables <= 200,
    "Keep 1 to 200 tables.",
    400,
  );
  const activeVisits = (await all()).filter((v) => !v.end);
  const blocked =
    activeVisits.some((v) => v.table > tables) ||
    waiting().some((r) => r.table > tables);
  check(
    !blocked,
    `Close open visits and requests on tables above ${tables} first.`,
    409,
  );
  const saved = await setTableCount(tables);
  receptionEvents.changed();
  res.json({ tables: saved });
});

router.post("/manage/menu", async (req, res) => {
  const body =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
  const { menu, revision } = body;
  check(
    Number.isInteger(revision) &&
      Array.isArray(menu) &&
      menu.length > 0 &&
      menu.length <= 250,
    "Keep 1 to 250 menu items.",
    400,
  );
  const items = menu.map((row) => {
    check(
      Array.isArray(row) && [5, 6, 7].includes(row.length),
      "Invalid menu row",
      400,
    );
    const [category, name, description, price, veg, spice = ""] = row;
    check(
      ["", "Not spicy", "Mild", "Medium", "Hot", "Extra hot"].includes(spice),
      "Invalid spice level",
      400,
    );
    check(
      [category, name, description].every((x) => typeof x === "string") &&
        category.trim() &&
        category.trim() !== "All" &&
        name.trim() &&
        category.length <= 60 &&
        name.length <= 100 &&
        description.length <= 240 &&
        Number.isInteger(price) &&
        price > 0 &&
        price <= 100000 &&
        typeof veg === "boolean",
      "Check dish name, category and whole rupee price.",
      400,
    );
    return [
      category.trim(),
      name.trim(),
      description.trim(),
      price,
      veg,
      spice,
      validateDetails(row[6]),
    ];
  });
  res.json(await updateMenu(items, revision));
});

router.post("/manage/photo", async (req, res) => {
  const body =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
  const { jpeg } = body;
  check(
    typeof jpeg === "string" && jpeg.length <= 900000,
    "Invalid photo size",
    400,
  );
  const bytes = Buffer.from(jpeg, "base64");
  check(
    bytes.length > 10 &&
      bytes.readUInt16BE(0) === 0xffd8 &&
      bytes.readUInt16BE(bytes.length - 2) === 0xffd9,
    "Invalid JPEG",
    400,
  );
  res.json({ id: await storePhoto(bytes) });
});

module.exports = router;
