const crypto = require("node:crypto");
const { callRpc } = require("./client");

async function storePhoto(jpeg) {
  const id = crypto.createHash("sha256").update(jpeg).digest("hex");
  await callRpc("kesari_store_photo", {
    p_id: id,
    p_base64: Buffer.from(jpeg).toString("base64"),
  });
  return id;
}

async function getPhoto(id) {
  const encoded = await callRpc("kesari_get_photo", { p_id: id });
  if (!encoded) return undefined;
  return Buffer.from(encoded, "base64");
}

module.exports = { storePhoto, getPhoto };
