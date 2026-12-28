const { callRpc } = require("./client");
const { invalidateConfigCache } = require("../lib/configCache");

async function getMenu() {
  const rows = await callRpc("kesari_get_menu");
  return rows[0];
}

async function updateMenu(menu, revision) {
  const rows = await callRpc("kesari_update_menu", {
    p_menu: menu,
    p_revision: revision,
  });
  if (!rows.length) {
    throw Object.assign(
      Error("Another admin changed the menu. Reload before editing."),
      { status: 409 },
    );
  }
  invalidateConfigCache();
  return rows[0];
}

module.exports = { getMenu, updateMenu };
