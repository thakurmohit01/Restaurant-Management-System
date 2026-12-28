function getAllowedOrigins() {
  return (process.env.FRONTEND_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

function corsMiddleware(req, res, next) {
  const origin = req.headers.origin;
  const allowed = getAllowedOrigins();
  if (allowed.length > 0) {
    res.append("Vary", "Origin");
  }
  if (origin && allowed.includes(origin)) {
    res.set({
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Headers": "Content-Type, X-Kesari",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    });
  }
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  next();
}

module.exports = { getAllowedOrigins, corsMiddleware };
