const { check } = require("../lib/access");

function securityMiddleware(req, res, next) {
  res.set({
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
  });
  if (req.method === "POST") {
    check(req.get("X-Kesari") === "1" && req.is("json"));
  }
  next();
}

module.exports = { securityMiddleware };
