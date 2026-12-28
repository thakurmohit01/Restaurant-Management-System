const cors = require("cors");

const DEV_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

function parseOrigins(raw) {
  return (raw || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

function getAllowedOrigins() {
  const configured = [
    ...parseOrigins(process.env.FRONTEND_ORIGIN),
    ...parseOrigins(process.env.CORS_ORIGIN),
    ...parseOrigins(process.env.BASE_URL),
  ];
  const unique = [...new Set(configured)];
  if (unique.length > 0) return unique;
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.NODE_ENV !== "test"
  ) {
    return DEV_ORIGINS;
  }
  return [];
}

function isOriginAllowed(origin, allowed) {
  return allowed.some((pattern) => {
    if (pattern === "*") return true;
    if (pattern === origin) return true;
    if (pattern.includes("*")) {
      const escaped = pattern
        .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, "[^/]+");
      return new RegExp(`^${escaped}$`).test(origin);
    }
    return false;
  });
}

const corsHandler = cors((req, callback) => {
  const origin = req.headers.origin;
  const allowed = getAllowedOrigins();
  const permitted = Boolean(origin) && isOriginAllowed(origin, allowed);

  callback(null, {
    origin: permitted ? origin : false,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-Kesari"],
    exposedHeaders: ["Content-Disposition", "Retry-After"],
    optionsSuccessStatus: 204,
    maxAge: 86400,
  });
});

function corsMiddleware(req, res, next) {
  if (getAllowedOrigins().length > 0) {
    res.vary("Origin");
  }
  return corsHandler(req, res, next);
}

module.exports = { getAllowedOrigins, isOriginAllowed, corsMiddleware };
