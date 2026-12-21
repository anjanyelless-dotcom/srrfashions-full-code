// Only this local launcher mounts the simulator. The normal API never loads it.
require("dotenv-flow/config");
const { Client } = require("pg");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const express = require("express");
const front = path.resolve(__dirname, "../../SRR-Fashions-React");
async function main() {
  const url = new URL(
    process.env.DEMO_DATABASE_URL ||
      process.env.DATABASE_URL ||
      "postgres://localhost/postgres",
  );
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    url.search
  )
    throw Error(
      "Set DEMO_DATABASE_URL to a local PostgreSQL connection without URL options.",
    );
  url.pathname = "/postgres";
  const root = new Client({ connectionString: url.href });
  await root.connect();
  try {
    if (
      !(
        await root.query(
          "SELECT 1 FROM pg_database WHERE datname='srr_fashions_demo'",
        )
      ).rowCount
    )
      await root.query("CREATE DATABASE srr_fashions_demo");
  } finally {
    await root.end();
  }
  url.pathname = "/srr_fashions_demo";
  const fs = require("node:fs");
  const keyPath = path.resolve(".local-demo-key");
  if (!fs.existsSync(keyPath))
    fs.writeFileSync(keyPath, randomBytes(32).toString("hex"), {
      flag: "wx",
      mode: 0o600,
    });
  const secret = fs.readFileSync(keyPath, "utf8").trim();
  if (secret.length < 32) throw Error("Invalid local demo key.");
  const origin = "http://127.0.0.1:3000";
  Object.assign(process.env, {
    NODE_ENV: "development",
    DATABASE_URL: url.href,
    JWT_SECRET: secret,
    SRR_LOCAL_DEMO: "1",
    STORAGE_TYPE: "local",
    UPLOAD_DIR: path.join(process.cwd(), "demo-uploads"),
    BACKEND_URL: origin,
    FRONTEND_URL: origin,
    CASHFREE_CLIENT_ID: "local",
    CASHFREE_CLIENT_SECRET: secret,
    CASHFREE_BASE_URL: origin + "/mock",
    LIVE_PAYMENT_TEST_MODE: "false",
    SMS_PROVIDER_MODE: "mock",
    ENABLE_MANUAL_UPI: "true",
    UPI_ID: "DEMO ONLY",
    UPI_QR_IMAGE_URL: "",
    UPI_PAYEE_NAME: "Demo shop",
    VITE_API_URL: "/api",
  });
  const pool = require("../src/config/database");
  const check = await pool.query(
    "SELECT to_regclass('public.srr_demo_install') AS marker, EXISTS (SELECT FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('pgmigrations')) AS populated",
  );
  if (check.rows[0].populated && !check.rows[0].marker)
    throw Error(
      "srr_fashions_demo already contains unrelated tables. Nothing overwritten.",
    );
  execFileSync(
    process.execPath,
    ["node_modules/node-pg-migrate/bin/node-pg-migrate.js", "up"],
    { stdio: "inherit" },
  );
  await require("./demo-data")(pool);
  execFileSync(process.execPath, ["node_modules/vite/bin/vite.js", "build"], {
    cwd: front,
    env: { ...process.env, NODE_ENV: "production", VITE_API_URL: "/api" },
    stdio: "inherit",
  });
  const local = express(),
    auth = require("../src/middleware/auth").authenticate;
  local.use((req, res, next) => {
    if (!["127.0.0.1", "localhost"].includes(req.hostname))
      return res.sendStatus(403);
    next();
  });
  local.use(
    "/demo-images",
    express.static(path.join(front, "src/assets/images")),
  );
  local.use("/uploads", express.static(process.env.UPLOAD_DIR));
  local.use("/mock", express.json(), (req, res, next) =>
    req.get("x-client-secret") === secret ? next() : res.sendStatus(403),
  );
  local.post("/mock/pg/orders", (req, res) =>
    res.json({
      order_id: req.body.order_id,
      payment_session_id: "demo_" + randomBytes(16).toString("hex"),
      order_status: "ACTIVE",
    }),
  );
  await pool.query(
    "CREATE TABLE IF NOT EXISTS demo_attempts(order_number text PRIMARY KEY,outcome text NOT NULL)",
  );
  async function outcome(id) {
    return (
      await pool.query(
        "SELECT outcome FROM demo_attempts WHERE order_number=$1",
        [id],
      )
    ).rows[0]?.outcome;
  }
  local.get("/mock/pg/orders/:number", async (req, res) =>
    res.json({
      order_id: req.params.number,
      order_status:
        (await outcome(req.params.number)) === "success" ? "PAID" : "ACTIVE",
    }),
  );
  local.get("/mock/pg/orders/:number/payments", async (req, res) => {
    const result = await outcome(req.params.number);
    res.json(
      result
        ? [
            {
              cf_payment_id: "SIM-" + req.params.number,
              payment_status: result === "success" ? "SUCCESS" : "FAILED",
            },
          ]
        : [],
    );
  });
  local.post(
    "/api/demo/payments/:id",
    express.json(),
    auth,
    async (req, res, next) => {
      try {
        const result = req.body.outcome;
        if (!["success", "failure"].includes(result))
          return res.sendStatus(400);
        const saved = await pool.query(
          `INSERT INTO demo_attempts(order_number,outcome)
 SELECT o.order_number,$3 FROM orders o JOIN payments p ON p.order_id=o.id
 WHERE o.id=$1 AND o.user_id=$2 AND o.order_status='PENDING' AND p.payment_status='PAYMENT_PENDING' AND p.payment_session_id LIKE 'demo_%'
 ON CONFLICT(order_number) DO UPDATE SET outcome=excluded.outcome WHERE demo_attempts.outcome<>'success'`,
          [req.params.id, req.user.id, result],
        );
        if (!saved.rowCount)
          return res.status(409).json({ error: "No pending test payment." });
        res.json(
          await require("../src/controllers/cashfreeController").syncCashfreePaymentStatus(
            Number(req.params.id),
          ),
        );
      } catch (e) {
        next(e);
      }
    },
  );
  const api = require("../src/app");
  local.use((req, res, next) =>
    req.path.startsWith("/api/") ? api(req, res, next) : next(),
  );
  local.use(express.static(path.join(front, "dist")));
  local.get("*", (req, res) =>
    res.sendFile(path.join(front, "dist/index.html")),
  );
  local.listen(3000, "127.0.0.1", () =>
    console.log(
      "LOCAL DEMO READY",
      origin,
      "Admin: /#/admin · admin@example.test · Buyer: buyer@example.test · Password for both: SrrDemo!2026",
    ),
  );
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
