const router = require("express").Router();
const { now, clean } = require("../lib/visits");
const { active, save } = require("../db/visits");
const { getTableCount } = require("../db/tables");
const { check } = require("../lib/access");
const { publicMenu } = require("../lib/menu");
const { requestSeat } = require("../lib/requests");
const receptionEvents = require("../lib/receptionEvents");

router.post("/guest/:action", async (req, res) => {
  const body =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
  const { table, visit, items } = body;
  const action = req.params.action;

  const tableCount = await getTableCount();
  check(
    Number.isInteger(table) && table >= 1 && table <= tableCount,
    "Unknown table",
    404,
  );

  const currentVisit = await active(table);
  if (!currentVisit?.owner) {
    check(action === "state");
    return requestSeat(req, res, table);
  }

  const sid = req.cookies["guest" + table];
  if (currentVisit.owner === sid && !currentVisit.ownerIp) {
    // Preserve an existing session from before IP locking was introduced.
    currentVisit.ownerIp = req.ip;
    await save(currentVisit);
  }

  if (currentVisit.owner !== sid || currentVisit.ownerIp !== req.ip) {
    check(action === "state");
    return res.json({ status: "taken" });
  }

  if (action !== "state") {
    check(visit === currentVisit.id);
    if (action === "help") {
      currentVisit.help ||= now();
    } else {
      const { menu, revision } = await publicMenu();
      check(
        body.revision === revision,
        "Menu changed. Refresh and review your order.",
        409,
      );
      check(
        action === "order" &&
          Array.isArray(items) &&
          items.length === menu.length &&
          items.every((n) => Number.isInteger(n) && n >= 0 && n <= 20) &&
          items.some(Boolean),
        "Check quantities",
        400,
      );
      check(
        body.sequence === currentVisit.orders.length,
        "Bill changed. Check your orders.",
        409,
      );
      const choices =
        body.choices === undefined
          ? menu.map((row) => row[6].choices[0] || "")
          : body.choices;
      check(
        Array.isArray(choices) &&
          choices.length === menu.length &&
          choices.every((choice, i) =>
            menu[i][6].choices.length
              ? menu[i][6].choices.includes(choice)
              : choice === "",
          ),
        "Invalid dish preference",
        400,
      );
      const lines = items.flatMap((qty, i) =>
        qty
          ? [
              {
                qty,
                name: menu[i][1],
                price: menu[i][3],
                preference: choices[i]
                  ? (menu[i][6].type === "spice" ? "Spice: " : "Sweetness: ") +
                    choices[i]
                  : "",
              },
            ]
          : [],
      );
      currentVisit.orders.push({ time: now(), lines });
      currentVisit.total += lines.reduce((sum, x) => sum + x.price * x.qty, 0);
    }
    await save(currentVisit, action === "order" ? body.revision : null);
    receptionEvents.changed();
  }

  res.json({ status: "approved", v: clean(currentVisit) });
});

module.exports = router;
