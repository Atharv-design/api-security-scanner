const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { promisify } = require("util");
const { createScopedAxios, isBlockedHost } = require("../security/safe-http.client");
const { calculateRisk } = require("../engines/risk-engine");

const execFileAsync = promisify(execFile);

const SPEC_PATHS = [
  "/openapi.json",
  "/swagger.json",
  "/v3/api-docs",
  "/v2/api-docs",
  "/api-docs",
];

async function fetchSpec(targetUrl, scanOptions) {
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

function auditOpenApiContract(spec, specUrl) {
  const issues = [];
  const servers = Array.isArray(spec.servers) ? spec.servers : [];
  if (servers.some((s) => typeof s?.url === "string" && s.url.startsWith("http://"))) {
    issues.push("Non-TLS http:// server URL defined in OpenAPI servers");
  }

  const securitySchemes =
    spec.components?.securitySchemes || spec.securityDefinitions || {};
  if (Object.keys(securitySchemes).length === 0) {
    issues.push("No securitySchemes / securityDefinitions declared in API contract");
  }

  const globalSecurity = Array.isArray(spec.security) ? spec.security : [];
  const paths = spec.paths && typeof spec.paths === "object" ? spec.paths : {};
  let unauthenticatedOps = 0;
  let missing4xxOps = 0;

  for (const [, methods] of Object.entries(paths)) {
    if (!methods || typeof methods !== "object") continue;
    for (const [method, op] of Object.entries(methods)) {
      if (!["get", "post", "put", "patch", "delete"].includes(method.toLowerCase())) continue;
      if (!op || typeof op !== "object") continue;

      const hasOpSecurity = Array.isArray(op.security)
        ? op.security.length > 0
        : globalSecurity.length > 0;
      if (!hasOpSecurity) unauthenticatedOps += 1;

      const responses = op.responses || {};
      if (!responses["401"] && !responses["403"] && !responses["429"]) {
        missing4xxOps += 1;
      }
    }
  }

  if (unauthenticatedOps > 0) {
    issues.push(`${unauthenticatedOps} operation(s) lack explicit security requirements`);
  }
  if (missing4xxOps > 0) {
    issues.push(`${missing4xxOps} operation(s) do not define 401/403/429 error responses`);
  }

  if (issues.length === 0) return [];

  const cvss = unauthenticatedOps > 0 || Object.keys(securitySchemes).length === 0 ? 6.5 : 4.3;
  return [
    {
      title: "API Contract Security Audit Issues (OpenAPI / 42Crunch-Style)",
      severity: cvss >= 6 ? "medium" : "low",
      description: `Static OpenAPI contract audit of ${specUrl} found ${issues.length} security specification gap(s): ${issues.join("; ")}.`,
      recommendation:
        "Define global securitySchemes, enforce authentication per operation, use HTTPS server URLs, and document strict 401/403/429 schemas.",
      cwe: "CWE-1059",
      owasp: "API9:2023-Improper Inventory Management",
      cvss,
      category: "API Contract Auditing",
      references: [
        "https://owasp.org/API-Security/editions/2023/en/0xa9-improper-inventory-management/",
        "https://swagger.io/specification/",
      ],
      remediationSteps: [
        "Add components.securitySchemes and apply security requirements across all protected endpoints.",
        "Replace http:// server entries with https:// and define explicit schema constraints + 4xx responses.",
      ],
      riskScore: calculateRisk({ cvss }),
      endpoint: specUrl,
      evidence: issues.join(" | "),
      verified: true,
    },
  ];
}

/**
 * Audits OpenAPI/Swagger contracts using 42Crunch CLI when FORTYTWOCRUNCH_API_TOKEN
 * is configured, plus a built-in static OpenAPI contract security auditor.
 */
const scanContractAudit = async (targetUrl, scanOptions = {}) => {
  try {
    const parsed = new URL(targetUrl);
    if (isBlockedHost(parsed.hostname, Boolean(scanOptions.allowInternal))) {
      return [];
    }
  } catch {
    return [];
  }

  const found = await fetchSpec(targetUrl, scanOptions);
  if (!found) return [];

  const findings = auditOpenApiContract(found.spec, found.specUrl);

  // Optional 42Crunch CLI integration when commercial token + CLI are configured
  const token = process.env.FORTYTWOCRUNCH_API_TOKEN;
  const cliBin = process.env.FORTYTWOCRUNCH_BIN || "42c";
  if (token) {
    const tmpSpec = path.join(os.tmpdir(), `42c-spec-${Date.now()}.json`);
    try {
      fs.writeFileSync(tmpSpec, JSON.stringify(found.spec), "utf8");
      const { stdout } = await execFileAsync(
        cliBin,
        ["audit", tmpSpec, "--json"],
        {
          timeout: 25000,
          maxBuffer: 5 * 1024 * 1024,
          env: { ...process.env, X_42C_API_KEY: token },
        },
      );
      if (stdout) {
        const parsed42c = JSON.parse(stdout);
        const score = Number(parsed42c?.grade?.score ?? parsed42c?.score);
        if (!Number.isNaN(score) && score < 75) {
          const cvss = 6.2;
          findings.push({
            title: "42Crunch API Contract Audit Score Below Threshold",
            severity: "medium",
            description: `42Crunch CLI audit scored ${found.specUrl} at ${score}/100 (threshold: 75).`,
            recommendation:
              "Remediate the 42Crunch OpenAPI schema, authentication, and data validation findings.",
            cwe: "CWE-1059",
            owasp: "API9:2023-Improper Inventory Management",
            cvss,
            category: "API Contract Auditing",
            references: ["https://docs.42crunch.com/"],
            remediationSteps: ["Address high-priority 42Crunch audit warnings in your OpenAPI spec."],
            riskScore: calculateRisk({ cvss }),
            endpoint: found.specUrl,
            evidence: `42Crunch score: ${score}/100`,
            verified: true,
          });
        }
      }
    } catch (err) {
      console.warn("[contract-audit.scanner] 42Crunch CLI skipped/failed:", err.message);
    } finally {
      try {
        if (fs.existsSync(tmpSpec)) fs.unlinkSync(tmpSpec);
      } catch {}
    }
  }

  return findings;
};

module.exports = {
  scanContractAudit,
};
