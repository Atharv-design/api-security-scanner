const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { promisify } = require("util");
const { isBlockedHost } = require("../security/safe-http.client");
const { calculateRisk } = require("../engines/risk-engine");

const execFileAsync = promisify(execFile);

function resolveToolBin(toolName) {
  const envKey = `${toolName.toUpperCase()}_BIN`;
  if (process.env[envKey]) return process.env[envKey];
  const localBin = path.resolve(__dirname, `../../../tools/${toolName}/${toolName}.exe`);
  if (fs.existsSync(localBin)) return localBin;
  return null;
}

function pdEnv() {
  return {
    ...process.env,
    HOME: os.tmpdir(),
    APPDATA: os.tmpdir(),
    LOCALAPPDATA: os.tmpdir(),
  };
}

function getHostname(targetUrl, allowInternal = false) {
  try {
    const parsed = new URL(targetUrl);
    if (isBlockedHost(parsed.hostname, Boolean(allowInternal))) return null;
    return parsed.hostname;
  } catch {
    return null;
  }
}

/**
 * Passive subdomain discovery via ProjectDiscovery Subfinder.
 */
const scanSubfinder = async (targetUrl, scanOptions = {}) => {
  const hostname = getHostname(targetUrl, scanOptions.allowInternal);
  if (!hostname) return [];

  const bin = resolveToolBin("subfinder");
  if (!bin) return [];

  try {
    const { stdout } = await execFileAsync(
      bin,
      ["-d", hostname, "-silent", "-timeout", "10", "-duc"],
      { timeout: 25000, maxBuffer: 5 * 1024 * 1024, env: pdEnv() },
    );
    const subdomains = (stdout || "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (subdomains.length === 0) return [];

    const cvss = 3.1;
    return [
      {
        title: "Subdomain Attack Surface Discovered (Subfinder)",
        severity: "low",
        description: `Subfinder enumerated ${subdomains.length} subdomain(s) for ${hostname}: ${subdomains.slice(0, 15).join(", ")}.`,
        recommendation:
          "Audit all discovered subdomains, decommission unused/orphaned DNS records, and ensure consistent authentication and WAF policies across all hosts.",
        cwe: "CWE-200",
        owasp: "API9:2023-Improper Inventory Management",
        cvss,
        category: "Attack Surface Discovery",
        references: ["https://owasp.org/API-Security/editions/2023/en/0xa9-improper-inventory-management/"],
        remediationSteps: [
          "Review discovered subdomains and remove stale or staging DNS records.",
        ],
        riskScore: calculateRisk({ cvss }),
        endpoint: targetUrl,
        evidence: `Discovered ${subdomains.length} subdomains: ${subdomains.slice(0, 20).join(", ")}`,
        verified: true,
      },
    ];
  } catch (err) {
    console.warn("[subfinder.scanner] Skipped/failed:", err.message);
    return [];
  }
};

/**
 * DNS record enumeration via ProjectDiscovery dnsx.
 */
const scanDnsx = async (targetUrl, scanOptions = {}) => {
  const hostname = getHostname(targetUrl, scanOptions.allowInternal);
  if (!hostname) return [];

  const bin = resolveToolBin("dnsx");
  if (!bin) return [];

  const tmpHostFile = path.join(os.tmpdir(), `dnsx-${Date.now()}-${Math.floor(Math.random() * 1000)}.txt`);
  try {
    fs.writeFileSync(tmpHostFile, `${hostname}\n`, "utf8");
    const { stdout } = await execFileAsync(
      bin,
      ["-l", tmpHostFile, "-a", "-aaaa", "-cname", "-mx", "-txt", "-resp", "-json", "-silent", "-duc"],
      { timeout: 15000, maxBuffer: 2 * 1024 * 1024, env: pdEnv() },
    );

    const lines = (stdout || "").split(/\r?\n/).filter(Boolean);
    if (lines.length === 0) return [];

    let recordSummary = [];
    for (const line of lines) {
      try {
        const parsed = JSON.parse(line);
        if (parsed.a?.length) recordSummary.push(`A: ${parsed.a.join(", ")}`);
        if (parsed.cname?.length) recordSummary.push(`CNAME: ${parsed.cname.join(", ")}`);
        if (parsed.mx?.length) recordSummary.push(`MX: ${parsed.mx.join(", ")}`);
        if (parsed.txt?.length) recordSummary.push(`TXT count: ${parsed.txt.length}`);
      } catch {}
    }

    if (recordSummary.length === 0) return [];

    const cvss = 2.0;
    return [
      {
        title: "DNS Infrastructure & Record Enumeration (dnsx)",
        severity: "low",
        description: `dnsx resolved public DNS records for ${hostname} (${recordSummary.join(" | ")}).`,
        recommendation:
          "Ensure TXT records do not leak internal service tokens and verify CNAME targets are actively claimed.",
        cwe: "CWE-200",
        owasp: "API9:2023-Improper Inventory Management",
        cvss,
        category: "Attack Surface Discovery",
        references: ["https://cwe.mitre.org/data/definitions/200.html"],
        remediationSteps: ["Review public DNS CNAME and TXT records periodically."],
        riskScore: calculateRisk({ cvss }),
        endpoint: targetUrl,
        evidence: recordSummary.join(" | "),
        verified: true,
      },
    ];
  } catch (err) {
    console.warn("[dnsx.scanner] Skipped/failed:", err.message);
    return [];
  } finally {
    try {
      if (fs.existsSync(tmpHostFile)) fs.unlinkSync(tmpHostFile);
    } catch {}
  }
};

/**
 * HTTP probing and technology fingerprinting via ProjectDiscovery httpx.
 */
const scanHttpx = async (targetUrl, scanOptions = {}) => {
  const hostname = getHostname(targetUrl, scanOptions.allowInternal);
  if (!hostname) return [];

  const bin = resolveToolBin("httpx");
  if (!bin) return [];

  try {
    const { stdout } = await execFileAsync(
      bin,
      ["-u", targetUrl, "-tech-detect", "-status-code", "-title", "-server", "-json", "-silent", "-duc"],
      { timeout: 20000, maxBuffer: 2 * 1024 * 1024, env: pdEnv() },
    );

    const lines = (stdout || "").split(/\r?\n/).filter(Boolean);
    if (lines.length === 0) return [];

    const parsed = JSON.parse(lines[0]);
    const tech = Array.isArray(parsed.tech) ? parsed.tech : [];
    const server = parsed.webserver || "";
    if (!tech.length && !server) return [];

    const cvss = 3.1;
    return [
      {
        title: "HTTP Technology & Server Stack Fingerprint (httpx)",
        severity: "low",
        description: `httpx probed ${targetUrl} (HTTP ${parsed.status_code || "200"}) and fingerprinted technologies: ${[...tech, server].filter(Boolean).join(", ")}.`,
        recommendation:
          "Suppress verbose Server/X-Powered-By headers and keep detected frameworks patched to current versions.",
        cwe: "CWE-200",
        owasp: "API8:2023-Security Misconfiguration",
        cvss,
        category: "Technology Stack",
        references: ["https://owasp.org/API-Security/editions/2023/en/0xa8-security-misconfiguration/"],
        remediationSteps: ["Disable framework/server version headers in production responses."],
        riskScore: calculateRisk({ cvss }),
        endpoint: targetUrl,
        evidence: `Status: ${parsed.status_code} | Server: ${server || "N/A"} | Tech: ${tech.join(", ") || "N/A"}`,
        verified: true,
      },
    ];
  } catch (err) {
    console.warn("[httpx.scanner] Skipped/failed:", err.message);
    return [];
  }
};

module.exports = {
  scanSubfinder,
  scanDnsx,
  scanHttpx,
};
