const path = require("node:path");

const BACKEND_ROOT = path.resolve(__dirname, "../..");
const ENV_FILE = path.join(BACKEND_ROOT, ".env");
const SCHEMA_FILE = path.join(BACKEND_ROOT, "supabase/schema.sql");

function getDataDir() {
  return process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(BACKEND_ROOT, "data");
}

function getLocalPgDir() {
  return path.join(getDataDir(), "local-postgres");
}

function getReportsDir() {
  const folder =
    process.env.LOCAL_POSTGRES === "1" ? "local-reports" : "supabase-reports";
  return path.join(getDataDir(), folder);
}

module.exports = {
  BACKEND_ROOT,
  ENV_FILE,
  SCHEMA_FILE,
  getDataDir,
  getLocalPgDir,
  getReportsDir,
};
