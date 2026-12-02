const axios = require("axios");
const net = require("net");

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\./,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

function isBlockedHost(hostname, allowInternal = false) {
  if (!hostname || allowInternal) return false;
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    return true;
  }
  if (net.isIP(host)) {
    return PRIVATE_IP_PATTERNS.some((re) => re.test(host));
  }
  return false;
}

function createScopedAxios(scanOptions = {}) {
  const instance = axios.create({
    timeout: scanOptions.timeout || 10000,
    maxRedirects: scanOptions.maxRedirects ?? 3,
    headers: {
      ...(scanOptions.headers || {}),
      ...(scanOptions.authHeaders || {}),
    },
  });

  instance.interceptors.request.use((config) => {
    try {
      const target = config.url || "";
      if (target && /^https?:\/\//i.test(target)) {
        const parsed = new URL(target);
        if (isBlockedHost(parsed.hostname, Boolean(scanOptions.allowInternal))) {
          throw new Error(`Blocked request to internal/private host: ${parsed.hostname}`);
        }
      }
    } catch (err) {
      return Promise.reject(err);
    }
    return config;
  });

  return instance;
}

module.exports = {
  createScopedAxios,
  isBlockedHost,
};
