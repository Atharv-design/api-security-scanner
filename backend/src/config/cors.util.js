const env = require("./env");

const allowedOrigins = ["http://localhost:5173", env.clientUrl].filter(Boolean);

// Normalize URL by trimming trailing slashes, whitespace, and converting to lowercase
const normalizeUrl = (url) => {
  if (!url) return "";
  return url.trim().replace(/\/+$/, "").toLowerCase();
};

const normalizedAllowedOrigins = allowedOrigins.map(normalizeUrl);

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  const normalized = normalizeUrl(origin);
  if (normalizedAllowedOrigins.includes(normalized)) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)) {
    return true;
  }
  return false;
};

module.exports = {
  allowedOrigins,
  isOriginAllowed,
  normalizeUrl,
};
