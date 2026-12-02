const cron = require("node-cron");
const Scan = require("../modules/scans/scan.model");
const Vulnerability = require("../modules/vulnerabilities/vulnerability.model");
const ApiEndpoint = require("../modules/inventory/api-endpoint.model");
const Report = require("../modules/reports/report.model");
const AuditLog = require("../modules/teams/audit.model");

const RETENTION_DAYS = 30;
const THROTTLE_MS = 30 * 60 * 1000; // Run at most once every 30 minutes on request trigger

let lastRunAt = 0;
let runningPromise = null;

function getRetentionCutoff() {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - RETENTION_DAYS);
  return cutoff;
}

/**
 * Automatically purges records older than 30 days (1 month) across the platform.
 */
async function purgeExpiredRecords() {
  if (runningPromise) return runningPromise;

  runningPromise = (async () => {
    const cutoff = getRetentionCutoff();
    lastRunAt = Date.now();

    try {
      const oldScans = await Scan.find({ createdAt: { $lt: cutoff } })
        .select("_id")
        .lean();
      const oldScanIds = oldScans.map((s) => s._id);

      const vulnFilter =
        oldScanIds.length > 0
          ? { $or: [{ createdAt: { $lt: cutoff } }, { scanId: { $in: oldScanIds } }] }
          : { createdAt: { $lt: cutoff } };

      const [scansRes, vulnsRes, endpointsRes, reportsRes, auditsRes] = await Promise.all([
        Scan.deleteMany({ createdAt: { $lt: cutoff } }),
        Vulnerability.deleteMany(vulnFilter),
        ApiEndpoint.deleteMany({ updatedAt: { $lt: cutoff } }),
        Report.deleteMany({ createdAt: { $lt: cutoff } }),
        AuditLog.deleteMany({ createdAt: { $lt: cutoff } }),
      ]);

      const totalDeleted =
        (scansRes.deletedCount || 0) +
        (vulnsRes.deletedCount || 0) +
        (endpointsRes.deletedCount || 0) +
        (reportsRes.deletedCount || 0) +
        (auditsRes.deletedCount || 0);

      if (totalDeleted > 0) {
        console.log(
          `[Retention] Purged >30d records — Scans: ${scansRes.deletedCount}, Vulns: ${vulnsRes.deletedCount}, Endpoints: ${endpointsRes.deletedCount}, Reports: ${reportsRes.deletedCount}, Audits: ${auditsRes.deletedCount}`,
        );
      }

      return {
        cutoff,
        scans: scansRes.deletedCount || 0,
        vulnerabilities: vulnsRes.deletedCount || 0,
        endpoints: endpointsRes.deletedCount || 0,
        reports: reportsRes.deletedCount || 0,
        audits: auditsRes.deletedCount || 0,
      };
    } catch (err) {
      console.error("[Retention] Cleanup error:", err.message);
      return null;
    } finally {
      runningPromise = null;
    }
  })();

  return runningPromise;
}

function runRetentionIfDue() {
  if (Date.now() - lastRunAt >= THROTTLE_MS && !runningPromise) {
    purgeExpiredRecords().catch(() => {});
  }
}

function startRetentionSchedule() {
  // Run immediately at startup
  purgeExpiredRecords().catch(() => {});

  // Run automatically every 6 hours
  const task = cron.schedule("0 */6 * * *", () => {
    purgeExpiredRecords().catch(() => {});
  });

  return task;
}

module.exports = {
  RETENTION_DAYS,
  getRetentionCutoff,
  purgeExpiredRecords,
  runRetentionIfDue,
  startRetentionSchedule,
};
