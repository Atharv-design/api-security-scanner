const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { promisify } = require("util");
const { isBlockedHost } = require("../security/safe-http.client");
const { calculateRisk } = require("../engines/risk-engine");

const execFileAsync = promisify(execFile);

function resolveArjunBin() {
  if (process.env.ARJUN_BIN) return process.env.ARJUN_BIN;
  const scoopBin = path.join(
    os.homedir(),
    "scoop",
    "apps",
    "python",
    "current",
    "Scripts",
    "arjun.exe",
  );
  if (fs.existsSync(scoopBin)) return scoopBin;
  return "arjun";
}

/**
 * Discovers hidden HTTP query/body parameters using Arjun.
 * Gracefully returns [] if Arjun is missing, times out, or target is internal.
 */
const scanArjun = async (targetUrl, scanOptions = {}) => {
  try {
    const parsed = new URL(targetUrl);
    if (isBlockedHost(parsed.hostname, Boolean(scanOptions.allowInternal))) {
      return [];
    }
  } catch {
    return [];
  }

  const tmpOut = path.join(os.tmpdir(), `arjun-${Date.now()}-${Math.floor(Math.random() * 1000)}.json`);
  const arjunBin = resolveArjunBin();

  try {
    await execFileAsync(
      arjunBin,
      ["-u", targetUrl, "-oJ", tmpOut, "-t", "5", "--stable", "-q"],
      { timeout: 25000, maxBuffer: 5 * 1024 * 1024 },
    );

    if (!fs.existsSync(tmpOut)) return [];
    const raw = fs.readFileSync(tmpOut, "utf8").trim();
    if (!raw) return [];

    const data = JSON.parse(raw);
    const findings = [];

    for (const [url, entry] of Object.entries(data)) {
      const params = Array.isArray(entry?.params) ? entry.params : [];
      if (params.length === 0) continue;

      const cvss = 3.7;
      findings.push({
        title: "Hidden HTTP Parameters Discovered (Arjun)",
        severity: "low",
        description: `Arjun discovered ${params.length} undocumented HTTP parameter(s) on ${url}: ${params.slice(0, 15).join(", ")}.`,
        recommendation:
          "Document all accepted parameters in your OpenAPI specification and strictly validate/whitelist allowed parameters on the server.",
        cwe: "CWE-200",
        owasp: "API9:2023-Improper Inventory Management",
        cvss,
        category: "Parameter Discovery",
        references: ["https://owasp.org/API-Security/editions/2023/en/0xa9-improper-inventory-management/"],
        remediationSteps: [
          "Remove unused or debug query/body parameters from production handlers.",
          "Enforce strict schema validation rejecting unexpected parameters.",
        ],
        riskScore: calculateRisk({ cvss }),
        endpoint: url,
        vulnerableParameter: params.slice(0, 15).join(", "),
        evidence: `Method: ${entry?.method || "GET"} | Discovered params: ${params.join(", ")}`,
        verified: true,
      });
    }

    return findings;
  } catch (err) {
    console.warn("[arjun.scanner] Skipped/failed:", err.message);
    return [];
  } finally {
    try {
      if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    } catch {}
  }
};

module.exports = {
  scanArjun,
};
