const { execFile } = require("child_process");
const fs = require("fs");
const net = require("net");
const os = require("os");
const path = require("path");
const { promisify } = require("util");
const { isBlockedHost } = require("../security/safe-http.client");
const { calculateRisk } = require("../engines/risk-engine");

const execFileAsync = promisify(execFile);

const COMMON_API_PORTS = [80, 443, 3000, 5000, 8000, 8080, 8443, 9000];

function resolveNaabuBin() {
  if (process.env.NAABU_BIN) return process.env.NAABU_BIN;
  const localBin = path.resolve(__dirname, "../../../tools/naabu/naabu.exe");
  if (fs.existsSync(localBin)) return localBin;
  return null;
}

function checkTcpPort(host, port, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    const done = (open) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(open ? port : null);
    };
    socket.setTimeout(timeoutMs);
    socket.on("connect", () => done(true));
    socket.on("timeout", () => done(false));
    socket.on("error", () => done(false));
    socket.connect(port, host);
  });
}

/**
 * Port discovery via ProjectDiscovery Naabu when installed,
 * with a safe Node.js TCP socket fallback for common API ports.
 */
const scanNaabu = async (targetUrl, scanOptions = {}) => {
  let hostname;
  try {
    const parsed = new URL(targetUrl);
    if (isBlockedHost(parsed.hostname, Boolean(scanOptions.allowInternal))) {
      return [];
    }
    hostname = parsed.hostname;
  } catch {
    return [];
  }

  let openPorts = [];
  let engineLabel = "TCP Port Check";
  const bin = resolveNaabuBin();

  if (bin) {
    try {
      const { stdout } = await execFileAsync(
        bin,
        ["-host", hostname, "-top-ports", "100", "-silent", "-duc"],
        {
          timeout: 20000,
          maxBuffer: 2 * 1024 * 1024,
          env: { ...process.env, HOME: os.tmpdir(), APPDATA: os.tmpdir(), LOCALAPPDATA: os.tmpdir() },
        },
      );
      openPorts = (stdout || "")
        .split(/\r?\n/)
        .map((line) => parseInt(line.split(":").pop(), 10))
        .filter((p) => Number.isInteger(p) && p > 0);
      engineLabel = "Naabu";
    } catch (err) {
      console.warn("[naabu.scanner] Naabu binary failed, falling back to TCP check:", err.message);
    }
  }

  if (openPorts.length === 0) {
    const results = await Promise.all(COMMON_API_PORTS.map((p) => checkTcpPort(hostname, p)));
    openPorts = results.filter(Boolean);
  }

  const nonStandardPorts = openPorts.filter((p) => p !== 80 && p !== 443);
  if (nonStandardPorts.length === 0) return [];

  const cvss = 4.3;
  return [
    {
      title: `Non-Standard API Ports Exposed (${engineLabel})`,
      severity: "low",
      description: `Port discovery on ${hostname} detected open non-standard ports: ${nonStandardPorts.join(", ")} (all open: ${openPorts.join(", ")}).`,
      recommendation:
        "Restrict non-HTTP/HTTPS management and development ports behind a firewall or private VPC and expose APIs only through your TLS gateway.",
      cwe: "CWE-200",
      owasp: "API9:2023-Improper Inventory Management",
      cvss,
      category: "Attack Surface Discovery",
      references: ["https://owasp.org/API-Security/editions/2023/en/0xa9-improper-inventory-management/"],
      remediationSteps: [
        "Close unused development ports (3000, 5000, 8000, 8080, 9000) on public interfaces.",
        "Enforce ingress firewall rules allowing only 80/443 at the edge.",
      ],
      riskScore: calculateRisk({ cvss }),
      endpoint: targetUrl,
      evidence: `Engine: ${engineLabel} | Open ports: ${openPorts.join(", ")}`,
      verified: true,
    },
  ];
};

module.exports = {
  scanNaabu,
};
