---
name: scanner-engine-integration
description: >-
  Use when adding a new security scanner, external engine/tool (e.g., Nuclei, Katana,
  custom repo), API discovery source, or vulnerability catalog entry to api-security-scanner
  so the 3-stage pipeline (Discovery -> Detection -> Remediation) stays error-free.
---

# Scanner & Engine Integration Runbook

Follow these contracts and registration steps whenever integrating a new scanner,
external CLI/repo engine, or API discovery module into `api-security-scanner`.

## 1. Module Contracts

### A. Discovery / Crawler Output (`crawlTarget` / external crawlers)
- Return `Array<{ path, url, params, method, source }>` and pass through `inferHttpMethod`.
- Filter out static binary assets (`.png`, `.jpg`, `.woff2`, `.css`, etc.) and overly long paths (>150 chars).
- Ensure `dbScan.crawledEndpoints` is populated before `ingestEndpointsFromScan(dbScan)` runs.

### B. Scanner / Engine Module (`backend/src/modules/scanner/<name>.scanner.js`)
- Export `async function scan<Name>(arg, scanOptions = {})` returning `Array<Finding>`.
- Accept either `targetUrl` (string) or `{ targetUrl, crawledEndpoints }` (when `needsCrawled: true`).
- **Never** throw unhandled errors; catch per-probe/network errors and return `[]` on failure.
- **SSRF Safety:** Always use `const { createScopedAxios } = require("../security/safe-http.client");`
  (`const axios = createScopedAxios(scanOptions);`) instead of raw `axios` for target HTTP requests.
- **External CLI / Repo Engines:** Guard binary/process execution with explicit timeouts (`execFile` / `spawn`
  with `timeout` + `killSignal`), check binary availability gracefully at runtime (return `[]` + log warning
  if missing so environments without the binary never crash), and normalize output into the Finding schema.

### C. Finding & Catalog Normalization
- Register new vulnerability keys in `backend/src/modules/vulnerabilities/vulnerability.catalog.js`
  (`title`, `description`, `recommendation`, `cwe`, `owasp`, `category`, `references`, `remediationSteps`,
  and CVSS vector/base fields).
- Construct findings via `createFinding(key)` from `backend/src/modules/vulnerabilities/vulnerability.factory.js`,
  then attach runtime fields: `endpoint`, `evidence`, `evidenceSnippet`, `vulnerableParameter`,
  `exploitPayload`, `verified`.
- Keep `title` unique per finding type (`scan.service.js` deduplicates `allFindings` by `title.toLowerCase().trim()`).

## 2. Mandatory Registration Checklist
1. Register the scanner in `SCAN_PROFILES` in `backend/src/modules/scans/scan.service.js`.
2. Sync the same scanner entry in `WORKER_SCAN_PROFILES` in `backend/src/queue/scan.worker.js`
   so Redis/BullMQ queue mode does not silently skip it.
3. Verify `dbScan.pipelineStages` category/title filters in `scan.service.js` capture the new findings.
4. Confirm AI remediation compatibility: `analyzeWithAI` in `backend/src/modules/ai/openrouter.service.js`
   reads `title`, `severity`, `cwe`, `owasp`, `endpoint`, `description`, and `evidence`.

## 3. Verification Before Completion
- Run `node -c` on every added/modified backend `.js` file.
- Start the backend (`npm --prefix backend start`) and verify `GET /health` returns `200 OK` (no missing-module crashes).
- Run a test scan against a safe target and verify:
  1. `activeScans` reaches `100%` without unhandled exceptions.
  2. Findings persist in `Vulnerability` with valid `cvss`, `severity`, `cwe`, `owasp`, and `remediationSteps`.
  3. `POST /api/ai/analyze` returns valid structured remediation JSON for the new finding.
