const router = require("express").Router();
const QR = require("qrcode");
const restaurant = require("../../config/restaurant");
const { waiting, decide } = require("../lib/requests");
const { now, clean } = require("../lib/visits");
const { active, save, all } = require("../db/visits");
const { getTableCount } = require("../db/tables");
const {
  check,
  loginGuard,
  verifyPassword,
  cookieOptions,
  staffPassword,
  staffSessions,
} = require("../lib/access");
const { requireStaff } = require("../middleware/auth");
const { getAllowedOrigins } = require("../middleware/cors");
const receptionEvents = require("../lib/receptionEvents");
const { download } = require("../reports/archive");

router.post("/login", (req, res) => {
  const body =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
  const lockKey = "staff:" + req.ip;
  loginGuard.assertAllowed(lockKey);
  if (!verifyPassword(body.password, staffPassword)) {
    const { remaining } = loginGuard.recordFailure(lockKey);
    check(
      false,
      `Incorrect password (${remaining} ${remaining === 1 ? "attempt" : "attempts"} left)`,
    );
  }
  loginGuard.recordSuccess(lockKey);
  const id = staffSessions.create();
  res.cookie("staff", id, cookieOptions()).json(true);
});

router.use("/staff", requireStaff);

router.get("/staff/events", receptionEvents.subscribe);

router.get("/staff/data", async (_req, res) => {
  const [tables, visits] = await Promise.all([getTableCount(), all()]);
  res.json({
    tables,
    pending: waiting(),
    today: now().slice(0, 10),
    visits: visits.map(clean),
  });
});

router.post("/staff/:action", async (req, res) => {
  const body =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
  const { table, id, amount, method, order } = body;
  const action = req.params.action;

  if (action === "logout") {
    staffSessions.delete(req.cookies.staff);
    return res.clearCookie("staff", cookieOptions()).json(true);
  }

  const tableCount = await getTableCount();
  check(Number.isInteger(table) && table >= 1 && table <= tableCount);
  const currentVisit = await active(table);

  if (action === "approve" || action === "decline") {
    await decide(table, id, action === "approve", currentVisit);
  } else {
    check(currentVisit && currentVisit.id === id, "Visit changed", 409);
    if (action === "resolve") {
      delete currentVisit.help;
    } else if (action === "serve") {
      check(Number.isInteger(order) && currentVisit.orders[order]?.lines);
      currentVisit.orders[order].served ||= now();
    } else {
      check(
        ["pay", "close"].includes(action) && amount === currentVisit.total,
        "Refresh and confirm the current bill",
        409,
      );
      if (action === "pay") {
        check(
          amount > 0 && ["Cash", "UPI", "Other"].includes(method),
          "Check payment details",
        );
        currentVisit.payment = { method, amount };
      }
      currentVisit.end = now();
      delete currentVisit.owner;
      delete currentVisit.ownerIp;
    }
    await save(currentVisit);
  }

  receptionEvents.changed();
  res.json(true);
});

router.get("/staff/pdf/:m", download);

router.get("/staff/qr/:n", async (req, res) => {
  const n = Number(req.params.n);
  const tableCount = await getTableCount();
  check(Number.isInteger(n) && n >= 1 && n <= tableCount);
  const baseUrl = (
    process.env.BASE_URL ||
    getAllowedOrigins().find((origin) => !origin.includes("*")) ||
    req.protocol + "://" + req.get("host")
  ).replace(/\/$/, "");
  const isDownload = req.query.download === "1";
  if (isDownload) {
    const slug =
      String(restaurant.name || "table")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "table";
    res.set(
      "Content-Disposition",
      `attachment; filename="${slug}-table-${n}-qr.png"`,
    );
  }
  res.type("png").send(
    await QR.toBuffer(`${baseUrl}/t/${n}`, {
      width: isDownload ? 800 : 420,
      margin: 2,
    }),
  );
});

module.exports = router;
