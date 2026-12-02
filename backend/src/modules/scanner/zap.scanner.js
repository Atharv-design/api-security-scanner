const axios = require("axios");
const { isBlockedHost } = require("../security/safe-http.client");
const { calculateRisk } = require("../engines/risk-engine");

const RISK_TO_SEVERITY = {
  "3": "high",
  "2": "medium",
  "1": "low",
  "0": "low",
};

const RISK_TO_CVSS = {
  "3": 7.5,
  "2": 5.3,
  "1": 3.1,
  "0": 2.0,
};

/**
 * Optional OWASP ZAP passive/alert integration.
 * Runs only when ZAP_API_URL is configured (e.g. http://127.0.0.1:8080).
 */
const scanZAP = async (targetUrl, scanOptions = {}) => {
  const zapApiUrl = process.env.ZAP_API_URL;
  if (!zapApiUrl) return [];

  try {
    const parsed = new URL(targetUrl);
    if (isBlockedHost(parsed.hostname, Boolean(scanOptions.allowInternal))) {
      return [];
    }
  } catch {
    return [];
  }

  try {
    const base = zapApiUrl.replace(/\/$/, "");
    const params = { baseurl: targetUrl, start: 0, count: 25 };
    if (process.env.ZAP_API_KEY) params.apikey = process.env.ZAP_API_KEY;

    // Trigger passive spider/access and fetch alerts
    await axios.get(`${base}/JSON/core/action/accessUrl/`, {
      params: { url: targetUrl, followRedirects: true, apikey: process.env.ZAP_API_KEY },
      timeout: 8000,
    }).catch(() => {});

    const res = await axios.get(`${base}/JSON/alert/view/alerts/`, {
      params,
      timeout: 10000,
    });

    const alerts = Array.isArray(res.data?.alerts) ? res.data.alerts : [];
    return alerts.map((alert) => {
      const riskCode = String(alert.riskcode || "1");
      const cvss = RISK_TO_CVSS[riskCode] || 3.1;
      return {
        title: `[OWASP ZAP] ${alert.alert || alert.name || "ZAP Alert"}`,
        severity: RISK_TO_SEVERITY[riskCode] || "low",
        description: alert.description || "Detected by OWASP ZAP.",
        recommendation: alert.solution || "Review OWASP ZAP remediation guidance.",
        cwe: alert.cweid ? `CWE-${alert.cweid}` : "CWE-200",
        owasp: "API8:2023-Security Misconfiguration",
        cvss,
        category: "OWASP ZAP DAST",
        references: alert.reference ? alert.reference.split(/\s+/).filter(Boolean) : [],
        remediationSteps: alert.solution ? [alert.solution] : [],
        riskScore: calculateRisk({ cvss }),
        endpoint: alert.url || targetUrl,
        vulnerableParameter: alert.param || "",
        evidence: alert.evidence || "",
        verified: true,
      };
    });
  } catch (err) {
    console.warn("[zap.scanner] ZAP daemon unavailable or failed:", err.message);
    return [];
  }
};

module.exports = {
  scanZAP,
};
