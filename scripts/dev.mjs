import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const backendDir = path.join(rootDir, "backend");
const frontendDir = path.join(rootDir, "frontend");

export function parseEnvValue(raw) {
  const trimmed = String(raw || "").trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function buildBackendOrigin(host, port) {
  const rawHost = String(host || "127.0.0.1").trim();
  const normalized =
    rawHost === "0.0.0.0" || rawHost === ""
      ? "127.0.0.1"
      : rawHost === "::"
        ? "::1"
        : rawHost;
  const formattedHost =
    normalized.includes(":") && !normalized.startsWith("[")
      ? `[${normalized}]`
      : normalized;
  return `http://${formattedHost}:${port}`;
}

function readBackendEnvValue(key) {
  const envPath = path.join(backendDir, ".env");
  if (!fs.existsSync(envPath)) return "";
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(new RegExp(`^${key}=(.*)$`));
    if (match) return parseEnvValue(match[1]);
  }
  return "";
}

function pipeLines(stream, prefix, target) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.length) target.write(`${prefix} ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer.length) target.write(`${prefix} ${buffer}\n`);
  });
}

async function waitForHealth(child, backendOrigin, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw Error(`Backend exited early with code ${child.exitCode}`);
    }
    try {
      const res = await fetch(`${backendOrigin}/api/health`);
      if (res.ok) return;
    } catch {
      // Backend still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw Error(`Timed out waiting for backend at ${backendOrigin}/api/health`);
}

function waitForExit(child, timeoutMs = 5000) {
  if (!child || child.exitCode !== null) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (child.exitCode === null) child.kill();
      resolve();
    }, timeoutMs);
    timer.unref();
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function main() {
  const isLocal = process.argv.includes("--local");
  const backendHost =
    process.env.HOST || readBackendEnvValue("HOST") || "127.0.0.1";
  const backendPort = Number(
    process.env.PORT || readBackendEnvValue("PORT") || 3220,
  );
  const backendOrigin = buildBackendOrigin(backendHost, backendPort);
  const backendEntry = path.join(
    backendDir,
    "server",
    isLocal ? "preview.js" : "index.js",
  );

  let shuttingDown = false;
  let backend = null;
  let frontend = null;

  async function stopAll(exitCode = 0) {
    if (shuttingDown) return;
    shuttingDown = true;

    const pending = [];
    if (frontend && frontend.exitCode === null) {
      frontend.kill();
      pending.push(waitForExit(frontend, 5000));
    }
    if (backend && backend.exitCode === null) {
      if (backend.connected) {
        backend.send("shutdown");
      } else {
        backend.kill("SIGTERM");
      }
      pending.push(waitForExit(backend, 5000));
    }
    await Promise.all(pending);
    process.exit(exitCode);
  }

  process.on("SIGINT", () => {
    stopAll(0);
  });
  process.on("SIGTERM", () => {
    stopAll(0);
  });

  backend = spawn(process.execPath, [backendEntry], {
    cwd: backendDir,
    env: {
      ...process.env,
      ...(isLocal ? { LOCAL_POSTGRES: "1" } : {}),
    },
    stdio: ["ignore", "pipe", "pipe", "ipc"],
  });
  pipeLines(backend.stdout, "[backend]", process.stdout);
  pipeLines(backend.stderr, "[backend]", process.stderr);

  backend.on("exit", (code) => {
    if (!shuttingDown) {
      console.error(`[dev] Backend stopped (code ${code ?? "signal"})`);
      stopAll(code || 1);
    }
  });

  try {
    await waitForHealth(backend, backendOrigin);
  } catch (err) {
    console.error(`[dev] ${err.message}`);
    await stopAll(1);
    return;
  }

  const viteBin = path.join(
    path.dirname(require.resolve("vite/package.json")),
    "bin",
    "vite.js",
  );
  frontend = spawn(process.execPath, [viteBin], {
    cwd: frontendDir,
    env: {
      ...process.env,
      API_PROXY_TARGET: backendOrigin,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  pipeLines(frontend.stdout, "[frontend]", process.stdout);
  pipeLines(frontend.stderr, "[frontend]", process.stderr);

  frontend.on("exit", (code) => {
    if (!shuttingDown) {
      console.error(`[dev] Frontend stopped (code ${code ?? "signal"})`);
      stopAll(code || 1);
    }
  });
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
