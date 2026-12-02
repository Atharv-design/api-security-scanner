const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { promisify } = require("util");
const { isBlockedHost } = require("../security/safe-http.client");
const { calculateRisk } = require("../engines/risk-engine");

const execFileAsync = promisify(execFile);

const LOCAL_NUCLEI_BIN = path.resolve(__dirname, "../../../tools/nuclei/v3.11.1/nuclei.exe");
const LOCAL_NUCLEI_TEMPLATES = path.resolve(
  __dirname,
  "../../../tools/nuclei-templates/v10.5.3/nuclei-templates-10.5.3",
);

const SEVERITY_MAP = {
  critical: "critical",
  high: "high",
  medium: "medium",
  low: "low",
  info: "low",
};

const DEFAULT_CVSS_BY_SEVERITY = {
  critical: 9.5,
  high: 7.8,
  medium: 5.5,
  low: 3.1,
};

/**
 * Runs ProjectDiscovery Nuclei template scanner against targetUrl.
 * Gracefully returns [] if the binary/templates are absent or target is internal.
 */
const scanNuclei = async (targetUrl, scanOptions = {}) => {
  const findings = [];

  let parsed;
  try {
    parsed = new URL(targetUrl);
    if (isBlockedHost(parsed.hostname, Boolean(scanOptions.allowInternal))) {
      return [];
    }
  } catch {
    return [];
  }

  const nucleiBin = process.env.NUCLEI_BIN || (fs.existsSync(LOCAL_NUCLEI_BIN) ? LOCAL_NUCLEI_BIN : null);
  const templatesDir =
    process.env.NUCLEI_TEMPLATES_DIR ||
    (fs.existsSync(LOCAL_NUCLEI_TEMPLATES) ? LOCAL_NUCLEI_TEMPLATES : null);

  if (!nucleiBin || !templatesDir) {
    console.warn("[nuclei.scanner] Nuclei binary or templates not found; skipping.");
    return [];
  }

  try {
    const args = [
      "-u",
      targetUrl,
      "-t",
      templatesDir,
      "-severity",
      "critical,high,medium,low",
      "-tags",
      "api,misconfig,exposure,cve,token,graphql,swagger,cors",
      "-jsonl",
      "-silent",
      "-duc",
      "-timeout",
      "8",
      "-rl",
      "50",
    ];

    const { stdout } = await execFileAsync(nucleiBin, args, {
      timeout: 45000,
      maxBuffer: 10 * 1024 * 1024,
      env: { ...process.env, HOME: os.tmpdir(), APPDATA: os.tmpdir(), LOCALAPPDATA: os.tmpdir() },
    });

    if (!stdout) return [];

    const lines = stdout.split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      let item;
      try {
        item = JSON.parse(line);
      } catch {
        continue;
      }

      const info = item.info || {};
      const rawSeverity = String(info.severity || "medium").toLowerCase();
      const severity = SEVERITY_MAP[rawSeverity] || "medium";
      const classification = info.classification || {};
      const cveList = Array.isArray(classification["cve-id"])
        ? classification["cve-id"]
        : classification["cve-id"]
          ? [classification["cve-id"]]
          : [];
      const cweList = Array.isArray(classification["cwe-id"])
        ? classification["cwe-id"]
        : classification["cwe-id"]
          ? [classification["cwe-id"]]
          : [];

      const cvss =
        Number(classification["cvss-score"]) ||
        DEFAULT_CVSS_BY_SEVERITY[severity] ||
        5.5;

      const refs = Array.isArray(info.reference)
        ? info.reference
        : info.reference
          ? [info.reference]
          : [];

      findings.push({
        title: `[Nuclei] ${info.name || item["template-id"] || "Template Finding"}`,
        severity,
        description:
          info.description ||
          `Detected by Nuclei template ${item["template-id"] || "unknown"} at ${item["matched-at"] || targetUrl}.`,
        recommendation:
          info.remediation ||
          "Review the matched endpoint configuration and apply vendor security patches or harden exposure.",
        cwe: cweList[0] || "CWE-200",
        cveId: cveList[0] || undefined,
        owasp: "API8:2023-Security Misconfiguration",
        cvss,
        category: "Nuclei Template Scan",
        references: refs,
        remediationSteps: info.remediation ? [info.remediation] : [],
        riskScore: calculateRisk({ cvss }),
        endpoint: item["matched-at"] || targetUrl,
        evidence: item["matcher-name"]
          ? `Template ${item["template-id"]} matched (${item["matcher-name"]})`
          : `Template ${item["template-id"]} matched`,
        evidenceSnippet: Array.isArray(item["extracted-results"])
          ? item["extracted-results"].slice(0, 3).join(", ")
          : "",
        verified: true,
      });
    }
  } catch (err) {
    // execFile rejects if nuclei exits non-zero or times out; still non-fatal to scan pipeline
    console.warn("[nuclei.scanner] Execution warning:", err.message);
  }

  return findings;
};

module.exports = {
  scanNuclei,
};
