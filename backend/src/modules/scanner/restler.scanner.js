const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { promisify } = require("util");
const { createScopedAxios, isBlockedHost } = require("../security/safe-http.client");
const { calculateRisk } = require("../engines/risk-engine");

const execFileAsync = promisify(execFile);

const SPEC_PATHS = ["/openapi.json", "/swagger.json", "/v3/api-docs", "/api-docs"];

async function fetchOpenApiSpec(targetUrl, scanOptions) {
  const axios = createScopedAxios(scanOptions);
  let origin;
  try {
    origin = new URL(targetUrl).origin;
  } catch {
    return null;
  }

  for (const suffix of SPEC_PATHS) {
    const specUrl = `${origin}${suffix}`;
    try {
      const res = await axios.get(specUrl, { timeout: 4000, validateStatus: () => true });
      if (
        res.status === 200 &&
        res.data &&
        typeof res.data === "object" &&
        (res.data.openapi || res.data.swagger || res.data.paths)
      ) {
        return { specUrl, spec: res.data };
      }
    } catch {}
  }
  return null;
}

/**
 * RESTler stateful API fuzzing adapter.
 * Runs when RESTLER_BIN is configured and an OpenAPI spec is discovered;
 * gracefully returns [] otherwise so the scan pipeline never fails.
 */
const scanRESTler = async (targetUrl, scanOptions = {}) => {
  try {
    const parsed = new URL(targetUrl);
    if (isBlockedHost(parsed.hostname, Boolean(scanOptions.allowInternal))) {
      return [];
    }
  } catch {
    return [];
  }

  const restlerBin = process.env.RESTLER_BIN;
  if (!restlerBin || !fs.existsSync(restlerBin)) {
    return [];
  }

  const found = await fetchOpenApiSpec(targetUrl, scanOptions);
  if (!found) return [];

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "restler-"));
  const specFile = path.join(workDir, "openapi.json");

  try {
    fs.writeFileSync(specFile, JSON.stringify(found.spec), "utf8");
    const { stdout, stderr } = await execFileAsync(
      restlerBin,
      ["fuzz-lean", "--grammar_file", specFile, "--time_budget", "0.02"],
      { cwd: workDir, timeout: 45000, maxBuffer: 5 * 1024 * 1024 },
    );

    const output = `${stdout || ""}\n${stderr || ""}`;
    if (!/5\d{2}|bug|RestlerBug|Unhandled/i.test(output)) return [];

    const cvss = 6.8;
    return [
      {
        title: "Stateful API Fuzzing Anomaly Detected (RESTler)",
        severity: "medium",
        description: `RESTler stateful fuzzing against ${found.specUrl} triggered 5xx or state-transition errors.`,
        recommendation:
          "Validate resource state transitions, enforce strict input bounds, and handle invalid request sequences gracefully.",
        cwe: "CWE-20",
        owasp: "API4:2023-Unrestricted Resource Consumption",
        cvss,
        category: "Stateful API Fuzzing",
        references: ["https://github.com/microsoft/restler-fuzzer"],
        remediationSteps: [
          "Inspect RESTler sequence logs and add state validation guards before resource mutations.",
        ],
        riskScore: calculateRisk({ cvss }),
        endpoint: found.specUrl,
        evidence: output.slice(0, 600),
        verified: true,
      },
    ];
  } catch (err) {
    console.warn("[restler.scanner] Skipped/failed:", err.message);
    return [];
  } finally {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {}
  }
};

module.exports = {
  scanRESTler,
};
