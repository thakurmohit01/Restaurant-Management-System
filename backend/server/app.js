const express = require("express");
const { corsMiddleware } = require("./middleware/cors");
const { securityMiddleware } = require("./middleware/security");
const { cookieMiddleware } = require("./middleware/cookies");
const { errorHandler } = require("./middleware/errorHandler");
const publicRoutes = require("./routes/public");
const guestRoutes = require("./routes/guest");
const staffRoutes = require("./routes/staff");
const adminRoutes = require("./routes/admin");

const app = express();

const trustProxy = (process.env.TRUST_PROXY || "").trim();
if (trustProxy) {
  if (trustProxy === "true") app.set("trust proxy", true);
  else if (trustProxy === "false") app.set("trust proxy", false);
  else if (/^\d+$/.test(trustProxy)) app.set("trust proxy", Number(trustProxy));
  else app.set("trust proxy", trustProxy);
} else if (process.env.RENDER === "true") {
  app.set("trust proxy", true);
}

app.use(
  corsMiddleware,
  securityMiddleware,
  cookieMiddleware,
  express.json({ limit: "1mb" }),
);

app.use("/api", publicRoutes, adminRoutes, guestRoutes, staffRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(errorHandler);

module.exports = app;
