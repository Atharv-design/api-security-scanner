const app = require("./src/app");
const connectDB = require("./src/config/db");
const env = require("./src/config/env");
const {
  getRedisClient,
  isRedisAvailable,
} = require("./src/queue/redis.client");
const { startScanWorker } = require("./src/queue/scan.worker");

process.on("unhandledRejection", (reason) => {
  console.error("⚠️ Unhandled Promise Rejection:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("⚠️ Uncaught Exception:", err);
});

const startServer = async () => {
  try {
    await connectDB();

    // Start 30-day automatic data retention cleanup
    const { startRetentionSchedule } = require("./src/jobs/retention.job");
    startRetentionSchedule();

    // Seed Threat Intelligence & GitHub Advisories (Sprint 35 RAG Ingestion)
    const externalSources = require("./src/modules/llm/rag/external.sources");
    externalSources.seedThreatCatalog().catch((e) =>
      console.error("Threat catalog seeding failed:", e.message),
    );
    externalSources.syncGitHubAdvisories().catch((e) =>
      console.error("GitHub advisory sync failed:", e.message),
    );

    // Bootstrap Redis client (lazy — does not block if Redis is unavailable)
    const redis = getRedisClient();

    // Wait briefly to let Redis handshake complete before starting worker
    if (redis) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      if (isRedisAvailable()) {
        startScanWorker(redis);
      } else {
        console.warn(
          "[Server] Redis not yet available — worker will not start. Scans run in-process.",
        );
      }
    }

    const http = require("http");
    const { createSocketServer } = require("./src/sockets");
    const server = http.createServer(app);

    // Harden HTTP keep-alive & request timeouts so proxies/browsers don't drop idle or long-running connections
    server.keepAliveTimeout = 65000;
    server.headersTimeout = 66000;
    server.requestTimeout = 180000;

    createSocketServer(server);

    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(`❌ Port ${env.port} is already in use by another process. Please stop existing background node processes.`);
      } else {
        console.error("❌ Server socket error:", err.message);
      }
    });

    server.listen(env.port, () => {
      console.log(`🚀 Server running on port ${env.port}`);
      console.log(
        `⚡ Scan mode: ${isRedisAvailable() ? "BullMQ queue" : "in-process"}`,
      );
    });

    const shutdown = (signal) => {
      console.log(`🛑 ${signal} received, closing HTTP server gracefully...`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 10000).unref();
    };
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("❌ Server startup failed");
    console.error(error);
    process.exit(1);
  }
};

startServer();
