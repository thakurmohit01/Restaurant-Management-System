const { callRpc } = require("./client");

const versions = new WeakMap();

function hydrateVisit(row) {
  if (!row) return undefined;
  const visit = { ...row.data, id: row.id };
  versions.set(visit, row.revision);
  return visit;
}

function conflict() {
  throw Object.assign(Error("Visit changed. Refresh and try again."), {
    status: 409,
  });
}

async function all() {
  const rows = await callRpc("kesari_list_visits");
  return rows.map(hydrateVisit);
}

async function active(table) {
  const rows = await callRpc("kesari_active_visit", { p_table: String(table) });
  return hydrateVisit(rows[0]);
}

async function save(visit, menuRevision = null) {
  const { id, ...data } = visit;
  let rows;
  try {
    rows = await callRpc("kesari_save_visit", {
      p_id: id ?? null,
      p_data: data,
      p_revision: id ? (versions.get(visit) ?? null) : null,
      p_menu_revision: menuRevision,
    });
  } catch (err) {
    if (err.code === "23505") conflict();
    throw err;
  }
  if (!rows.length) conflict();
  visit.id = rows[0].id;
  versions.set(visit, rows[0].revision);
}

module.exports = { all, active, save };
