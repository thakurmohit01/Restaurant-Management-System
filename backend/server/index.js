const fs = require("node:fs");
const { ENV_FILE } = require("./lib/paths");

if (fs.existsSync(ENV_FILE) && process.env.NODE_ENV !== "test") {
  process.loadEnvFile(ENV_FILE);
}

const app = require("./app");
const { init, close } = require("./db/client");
const { loadPublicConfig } = require("./routes/public");
const { now } = require("./lib/visits");
const { stopCleanup } = require("./lib/access");
const receptionEvents = require("./lib/receptionEvents");
const { schedule } = require("./reports/archive");

const initialMonth =
  process.env.NODE_ENV === "test" ? process.env.TEST_MONTH : now().slice(0, 7);

init(initialMonth)
  .then((firstMonth) => {
    const stopArchive = schedule(firstMonth);
    const port = Number(process.env.PORT) || 3220;
    const host =
      process.env.HOST ||
      (process.env.RENDER === "true" || process.env.NODE_ENV === "production"
        ? "0.0.0.0"
        : "127.0.0.1");
    const server = app.listen(port, host, () => {
      console.log(`Ready on http://${host}:${port}`);
      loadPublicConfig().catch(() => {});
    });

    let shuttingDown = false;
    const shutdown = () => {
      if (shuttingDown) return;
      shuttingDown = true;
      stopArchive();
      stopCleanup();
      receptionEvents.closeAll();

      const forceTimer = setTimeout(() => {
        server.closeAllConnections?.();
        process.exit(1);
      }, 5000);
      forceTimer.unref();

      server.close(async (serverErr) => {
        clearTimeout(forceTimer);
        let exitCode = 0;
        if (serverErr) {
          console.error(
            "Server close failed:",
            serverErr.code || serverErr.message,
          );
          exitCode = 1;
        }
        try {
          await close();
        } catch (dbErr) {
          console.error("Database close failed:", dbErr.code || dbErr.message);
          exitCode = 1;
        }
        process.exit(exitCode);
      });
      server.closeIdleConnections?.();
    };

    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
    process.on("message", (msg) => {
      if (msg === "shutdown") shutdown();
    });
  })
  .catch((err) => {
    console.error(
      "Database startup failed:",
      err.code ||
        err.message ||
        "Check SUPABASE_URL and SUPABASE_SECRET_KEY in backend/.env, or use npm run preview",
    );
    process.exit(1);
  });
