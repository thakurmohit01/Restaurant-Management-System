const fs = require("node:fs");
const restaurant = require("../../config/restaurant");
const { SCHEMA_FILE, getLocalPgDir } = require("../lib/paths");
const { invalidateConfigCache } = require("../lib/configCache");

const RPC_SPECS = {
  kesari_init: {
    params: ["p_first_month", "p_default_menu"],
    casts: ["text", "jsonb"],
    scalar: true,
  },
  kesari_list_visits: { params: [], casts: [], scalar: false },
  kesari_active_visit: { params: ["p_table"], casts: ["text"], scalar: false },
  kesari_save_visit: {
    params: ["p_id", "p_data", "p_revision", "p_menu_revision"],
    casts: ["integer", "jsonb", "integer", "integer"],
    scalar: false,
  },
  kesari_get_menu: { params: [], casts: [], scalar: false },
  kesari_update_menu: {
    params: ["p_menu", "p_revision"],
    casts: ["jsonb", "integer"],
    scalar: false,
  },
  kesari_store_photo: {
    params: ["p_id", "p_base64"],
    casts: ["text", "text"],
    scalar: true,
  },
  kesari_get_photo: { params: ["p_id"], casts: ["text"], scalar: true },
  kesari_get_tables: { params: [], casts: [], scalar: true },
  kesari_set_tables: { params: ["p_tables"], casts: ["integer"], scalar: true },
};

let pglite = null;
let supabase = null;

async function init(month, options = {}) {
  await close();

  if (process.env.LOCAL_POSTGRES === "1") {
    const { PGlite } = require("@electric-sql/pglite");
    const target =
      process.env.NODE_ENV === "test" ? "memory://" : getLocalPgDir();
    if (target !== "memory://") {
      fs.mkdirSync(target, { recursive: true });
    }
    pglite = new PGlite(target);
    await pglite.exec(
      fs.readFileSync(SCHEMA_FILE, "utf8").replace(/^\uFEFF/, ""),
    );
  } else if (options.supabaseClient) {
    supabase = options.supabaseClient;
  } else {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) {
      throw Error(
        "Set SUPABASE_URL and SUPABASE_SECRET_KEY in backend/.env, or use npm run preview for local data.",
      );
    }
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      throw Error("SUPABASE_URL must be a valid http(s) URL.");
    }
    if (!["https:", "http:"].includes(parsed.protocol)) {
      throw Error("SUPABASE_URL must use https:// (or http:// for local dev).");
    }
    const { createClient } = require("@supabase/supabase-js");
    supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return callRpc("kesari_init", {
    p_first_month: month,
    p_default_menu: restaurant.menu,
  });
}

async function callRpc(name, params = {}) {
  const spec = RPC_SPECS[name];
  if (!spec) throw Error("Unknown database RPC: " + name);

  if (pglite) {
    const args = spec.params.map((key, idx) => {
      const value = params[key] === undefined ? null : params[key];
      return spec.casts[idx] === "jsonb" && value !== null
        ? JSON.stringify(value)
        : value;
    });
    const placeholders = spec.casts
      .map((cast, i) => `$${i + 1}::${cast}`)
      .join(", ");
    const sql = spec.scalar
      ? `select public.${name}(${placeholders}) as value`
      : `select * from public.${name}(${placeholders})`;
    const result = await pglite.query(sql, args);
    return spec.scalar ? result.rows[0]?.value : result.rows;
  }

  if (supabase) {
    const payload = {};
    for (const key of spec.params) {
      payload[key] = params[key] === undefined ? null : params[key];
    }
    const { data, error } = await supabase.rpc(name, payload);
    if (error) {
      throw Object.assign(Error(error.message || "Supabase RPC error"), {
        code: error.code,
      });
    }
    return spec.scalar ? data : data || [];
  }

  throw Error("Database has not been initialized.");
}

async function close() {
  invalidateConfigCache();
  const current = pglite;
  pglite = null;
  supabase = null;
  if (current) {
    await current.close();
  }
}

module.exports = { init, callRpc, close };
