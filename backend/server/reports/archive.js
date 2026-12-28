const fs = require("node:fs");
const path = require("node:path");
const { all } = require("../db/visits");
const { now } = require("../lib/visits");
const { check } = require("../lib/access");
const { getReportsDir } = require("../lib/paths");
const renderReport = require("./report");

function ensureReportsDir() {
  const dir = getReportsDir();
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

async function archive(firstMonth) {
  const dir = ensureReportsDir();
  const current = now().slice(0, 7);
  const missing = [];

  for (
    let m = firstMonth;
    m < current;
    m = new Date(Date.parse(m + "-01") + 32 * 86400000)
      .toISOString()
      .slice(0, 7)
  ) {
    const file = path.join(dir, m + ".pdf");
    if (!fs.existsSync(file)) missing.push({ month: m, file });
  }

  if (!missing.length) return;

  const visits = await all();
  for (const { month, file } of missing) {
    await renderReport(month, visits, fs.createWriteStream(file + ".tmp"));
    fs.renameSync(file + ".tmp", file);
  }
}

async function download(req, res) {
  const { m } = req.params;
  check(/^\d{4}-(0[1-9]|1[012])$/.test(m) && m <= now().slice(0, 7));
  const dir = ensureReportsDir();
  const file = path.join(dir, m + ".pdf");
  if (fs.existsSync(file)) return res.download(file);
  res.attachment(m + ".pdf");
  await renderReport(m, await all(), res);
}

function schedule(firstMonth) {
  let stopped = false;
  let timer = null;

  const tick = async () => {
    if (stopped) return;
    try {
      await archive(firstMonth);
    } catch (e) {
      console.error("Archive failed", e.code || e.message);
    } finally {
      if (!stopped) {
        timer = setTimeout(tick, 60000);
        timer.unref();
      }
    }
  };

  tick();

  return function stop() {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}

module.exports = { schedule, download };
