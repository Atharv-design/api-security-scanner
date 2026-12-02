const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { promisify } = require("util");
const { createScopedAxios, isBlockedHost } = require("../security/safe-http.client");
const { calculateRisk } = require("../engines/risk-engine");

const execFileAsync = promisify(execFile);

const SCHEMA_CANDIDATES = [
  "/openapi.json",
  "/swagger.json",
  "/v3/api-docs",
  "/v2/api-docs",
  "/api-docs",
  "/swagger/v1/swagger.json",
];

function resolveSchemathesisBin() {
  if (process.env.SCHEMATHESIS_BIN) return process.env.SCHEMATHESIS_BIN;
  const scoopBin = path.join(
    os.homedir(),
    "scoop",
    "apps",
    "python",
    "current",
    "Scripts",
    "schemathesis.exe",
  );
  if (fs.existsSync(scoopBin)) return scoopBin;
  return "schemathesis";
}

async function discoverSchemaUrl(targetUrl, scanOptions) {
  const axios = createScopedAxios(scanOptions);
  let origin;
  try {
    origin = new URL(targetUrl).origin;
  } catch {
    return null;
  }

  for (const suffix of SCHEMA_CANDIDATES) {
    const candidate = `${origin}${suffix}`;
    try {
      const res = await axios.get(candidate, {
        timeout: 4000,
        validateStatus: () => true,
      });
      if (
        res.status === 200 &&
        res.data &&
        typeof res.data === "object" &&
        (res.data.openapi || res.data.swagger || res.data.paths)
      ) {
        return candidate;
      }
    } catch {}
  }
  return null;
}

/**
 * Runs Schemathesis property-based API contract testing when an OpenAPI/Swagger schema is exposed.
 * Gracefully returns [] if no schema is found or Schemathesis is unavailable.
 */
const scanSchemathesis = async (targetUrl, scanOptions = {}) => {
  try {
    const parsed = new URL(targetUrl);
    if (isBlockedHost(parsed.hostname, Boolean(scanOptions.allowInternal))) {
      return [];
    }
  } catch {
    return [];
  }

  const schemaUrl = await discoverSchemaUrl(targetUrl, scanOptions);
  if (!schemaUrl) return [];

  const bin = resolveSchemathesisBin();
  try {
    const { stdout, stderr } = await execFileAsync(
      bin,
      ["run", schemaUrl, "--max-examples", "5", "--request-timeout", "5"],
      {
        timeout: 30000,
        maxBuffer: 5 * 1024 * 1024,
        env: { ...process.env, PYTHONIOENCODING: "utf-8" },
      },
    );

    const output = `${stdout || ""}\n${stderr || ""}`;
    const hasFailures = /FAIL|ERROR|5\d{2}\s+Internal Server Error|Schema violation/i.test(output);
    if (!hasFailures) return [];

    const cvss = 6.5;
    return [
      {
        title: "OpenAPI Contract & Schema Validation Failures (Schemathesis)",
        severity: "medium",
        description: `Schemathesis property-based testing against ${schemaUrl} detected API contract violations or unhandled server errors.`,
        recommendation:
          "Enforce strict request/response schema validation matching your OpenAPI specification and handle malformed inputs without 5xx errors.",
        cwe: "CWE-20",
        owasp: "API3:2023-Broken Object Property Level Authorization",
        cvss,
        category: "API Contract Testing",
        references: ["https://schemathesis.readthedocs.io/"],
        remediationSteps: [
          "Validate all incoming query, path, and JSON body fields against the OpenAPI schema.",
          "Return structured 400/422 validation errors instead of unhandled 500 responses.",
        ],
        riskScore: calculateRisk({ cvss }),
        endpoint: schemaUrl,
        evidence: output.slice(0, 600),
        verified: true,
      },
    ];
  } catch (err) {
    const combined = `${err.stdout || ""}\n${err.stderr || ""}`;
    if (/FAIL|5\d{2}\s+Internal Server Error/i.test(combined)) {
      const cvss = 6.5;
      return [
        {
          title: "OpenAPI Contract & Schema Validation Failures (Schemathesis)",
          severity: "medium",
          description: `Schemathesis detected API contract failures on ${schemaUrl}.`,
          recommendation:
            "Enforce strict OpenAPI request/response schema validation and prevent unhandled 5xx responses.",
          cwe: "CWE-20",
          owasp: "API3:2023-Broken Object Property Level Authorization",
          cvss,
          category: "API Contract Testing",
          references: ["https://schemathesis.readthedocs.io/"],
          remediationSteps: [
            "Validate request payloads against OpenAPI schema definitions.",
          ],
          riskScore: calculateRisk({ cvss }),
          endpoint: schemaUrl,
          evidence: combined.slice(0, 600),
          verified: true,
        },
      ];
    }
    console.warn("[schemathesis.scanner] Skipped/failed:", err.message);
    return [];
  }
};

module.exports = {
  scanSchemathesis,
};
