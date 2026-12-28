const IST_OFFSET_MS = 19800000;

const now = () =>
  new Date(Date.now() + IST_OFFSET_MS)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");

const clean = ({ owner, ownerIp, ...visit }) => visit;

module.exports = { now, clean };
