const axios = require("axios");
const { getCVEDetails } = require("./nvd.service");

const EPSS_URL = "https://api.first.org/data/v1/epss";
const CISA_KEV_URL =
  "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

const epssCache = new Map();
const EPSS_TTL_MS = 24 * 60 * 60 * 1000;

let kevCache = { map: null, ts: 0 };
const KEV_TTL_MS = 12 * 60 * 60 * 1000;

const OWASP_API_TOP_10_2023 = [
  {
    id: "API1:2023",
    name: "Broken Object Level Authorization",
    keywords: ["bola", "idor", "object level", "cwe-639", "cwe-284"],
  },
  {
    id: "API2:2023",
    name: "Broken Authentication",
    keywords: ["jwt", "auth", "token", "session", "cookie", "oauth", "cwe-287", "cwe-347", "cwe-798"],
  },
  {
    id: "API3:2023",
    name: "Broken Object Property Level Authorization",
    keywords: ["mass assignment", "excessive data", "proto", "pollution", "cwe-915", "cwe-213"],
  },
  {
    id: "API4:2023",
    name: "Unrestricted Resource Consumption",
    keywords: ["rate limit", "dos", "throttl", "graphql", "batch", "cwe-770", "cwe-400"],
  },
  {
    id: "API5:2023",
    name: "Broken Function Level Authorization",
    keywords: ["bfla", "function level", "privilege", "admin", "cwe-285", "cwe-862"],
  },
  {
    id: "API6:2023",
    name: "Unrestricted Access to Sensitive Business Flows",
    keywords: ["business flow", "automation", "csrf", "cwe-352"],
  },
  {
    id: "API7:2023",
    name: "Server Side Request Forgery",
    keywords: ["ssrf", "metadata", "cwe-918"],
  },
  {
    id: "API8:2023",
    name: "Security Misconfiguration",
    keywords: [
      "cors", "header", "csp", "hsts", "clickjacking", "ssl", "tls", "sniffing",
      "referrer", "smuggling", "cache", "env", "git", "swagger", "exposed", "cwe-16", "cwe-942", "cwe-1021",
    ],
  },
  {
    id: "API9:2023",
    name: "Improper Inventory Management",
    keywords: ["inventory", "versioning", "openapi", "shadow", "deprecated", "cwe-1059"],
  },
  {
    id: "API10:2023",
    name: "Unsafe Consumption of APIs",
    keywords: ["sql", "xss", "command", "ssti", "xxe", "ldap", "xpath", "redirect", "traversal", "cwe-89", "cwe-79", "cwe-78", "cwe-611"],
  },
];

function mapOwaspApiTop10(vuln = {}) {
  const haystack = [vuln.owasp, vuln.title, vuln.category, vuln.cwe]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  for (const entry of OWASP_API_TOP_10_2023) {
    if (
      haystack.includes(entry.id.toLowerCase()) ||
      entry.keywords.some((kw) => haystack.includes(kw))
    ) {
      return `${entry.id} - ${entry.name}`;
    }
  }
  return vuln.owasp || "API8:2023 - Security Misconfiguration";
}

async function getEPSSScore(cveId) {
  if (!cveId || !/^CVE-\d{4}-\d+$/i.test(cveId)) return null;
  const normalized = cveId.toUpperCase();

  const cached = epssCache.get(normalized);
  if (cached && Date.now() - cached.ts < EPSS_TTL_MS) {
    return cached.data;
  }

  try {
    const res = await axios.get(EPSS_URL, {
      params: { cve: normalized },
      timeout: 5000,
    });
    const entry = res.data?.data?.[0];
    if (!entry) return null;

    const data = {
      cve: normalized,
      epss: Number(entry.epss),
      percentile: Number(entry.percentile),
      date: entry.date,
    };
    epssCache.set(normalized, { data, ts: Date.now() });
    return data;
  } catch (err) {
    console.warn(`[epss] Lookup failed for ${normalized}:`, err.message);
    return null;
  }
}

async function getCISAKEVStatus(cveId) {
  if (!cveId || !/^CVE-\d{4}-\d+$/i.test(cveId)) return null;
  const normalized = cveId.toUpperCase();

  try {
    if (!kevCache.map || Date.now() - kevCache.ts > KEV_TTL_MS) {
      const res = await axios.get(CISA_KEV_URL, { timeout: 8000 });
      const list = Array.isArray(res.data?.vulnerabilities)
        ? res.data.vulnerabilities
        : [];
      const map = new Map();
      for (const item of list) {
        if (item.cveID) map.set(item.cveID.toUpperCase(), item);
      }
      kevCache = { map, ts: Date.now() };
    }

    const hit = kevCache.map.get(normalized);
    if (!hit) {
      return { cve: normalized, knownExploited: false };
    }

    return {
      cve: normalized,
      knownExploited: true,
      vendorProject: hit.vendorProject,
      product: hit.product,
      dateAdded: hit.dateAdded,
      dueDate: hit.dueDate,
      requiredAction: hit.requiredAction,
      knownRansomwareCampaignUse: hit.knownRansomwareCampaignUse,
    };
  } catch (err) {
    console.warn(`[cisa-kev] Lookup failed for ${normalized}:`, err.message);
    return null;
  }
}

function extractCveId(vuln = {}) {
  if (vuln.cveId && /^CVE-\d{4}-\d+$/i.test(vuln.cveId)) {
    return vuln.cveId.toUpperCase();
  }
  const text = `${vuln.title || ""} ${vuln.description || ""} ${vuln.evidence || ""}`;
  const match = text.match(/CVE-\d{4}-\d{4,7}/i);
  return match ? match[0].toUpperCase() : null;
}

/**
 * Enriches a vulnerability with NVD, CVE, CWE, OWASP API Top 10, EPSS, and CISA KEV context.
 */
async function enrichVulnerabilityIntelligence(vuln = {}) {
  const cveId = extractCveId(vuln);
  const owaspApi2023 = mapOwaspApiTop10(vuln);

  const [nvdResult, epssResult, kevResult] = await Promise.allSettled([
    cveId ? getCVEDetails(cveId) : Promise.resolve(null),
    cveId ? getEPSSScore(cveId) : Promise.resolve(null),
    cveId ? getCISAKEVStatus(cveId) : Promise.resolve(null),
  ]);

  return {
    cveId,
    cwe: vuln.cwe || "CWE-200",
    owaspApi2023,
    nvd: nvdResult.status === "fulfilled" ? nvdResult.value : null,
    epss: epssResult.status === "fulfilled" ? epssResult.value : null,
    cisaKev: kevResult.status === "fulfilled" ? kevResult.value : null,
  };
}

module.exports = {
  getEPSSScore,
  getCISAKEVStatus,
  mapOwaspApiTop10,
  enrichVulnerabilityIntelligence,
};
