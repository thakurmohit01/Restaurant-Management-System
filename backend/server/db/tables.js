const restaurant = require("../../config/restaurant");
const { callRpc } = require("./client");
const {
  getCachedTableCount,
  invalidateConfigCache,
} = require("../lib/configCache");

async function getTableCount() {
  return getCachedTableCount(async () => {
    const count = await callRpc("kesari_get_tables");
    return Number.isInteger(count) && count >= 1 ? count : restaurant.tables;
  });
}

async function setTableCount(tables) {
  const saved = await callRpc("kesari_set_tables", { p_tables: tables });
  invalidateConfigCache();
  return saved;
}

module.exports = { getTableCount, setTableCount };
