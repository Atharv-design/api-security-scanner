const dns = require("dns");
const net = require("net");

const geoCache = new Map();
const GEO_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const isPrivateIp = (ip) => {
  if (!ip) return true;
  if (ip === "::1" || ip === "127.0.0.1" || ip.startsWith("127.")) return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.")) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  return false;
};

const extractHostname = (targetUrl) => {
  if (!targetUrl) return "";
  try {
    const withProto = /^https?:\/\//i.test(targetUrl) ? targetUrl : `https://${targetUrl}`;
    return new URL(withProto).hostname;
  } catch {
    return String(targetUrl).replace(/^https?:\/\//i, "").split("/")[0].split(":")[0];
  }
};

const resolveIpv4 = async (host) => {
  if (net.isIP(host)) return host;

  try {
    const records = await dns.promises.resolve4(host);
    if (records && records.length > 0) return records[0];
  } catch {
    // Try lookup
  }

  try {
    const lookup = await dns.promises.lookup(host, { family: 4 });
    if (lookup?.address) return lookup.address;
  } catch {
    // Try DoH fallback
  }

  try {
    const dohRes = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=A`,
      {
        headers: { Accept: "application/dns-json" },
        signal: AbortSignal.timeout(3500),
      },
    );
    if (dohRes.ok) {
      const dohJson = await dohRes.json();
      const aRecord = (dohJson?.Answer || []).find((a) => a.type === 1 && net.isIPv4(a.data));
      if (aRecord?.data) return aRecord.data;
    }
  } catch {
    // Ignore DoH error
  }

  return null;
};

const lookupGeoByIp = async (ip, host) => {
  // 1. ipwho.is (HTTPS, no key)
  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: AbortSignal.timeout(3500),
    });
    if (res.ok) {
      const json = await res.json();
      if (json && json.success !== false && typeof json.latitude === "number" && typeof json.longitude === "number") {
        return {
          ip: json.ip || ip,
          host,
          city: json.city || "",
          region: json.region || "",
          country: json.country || "",
          countryCode: json.country_code || "",
          lat: json.latitude,
          lon: json.longitude,
          isp: json.connection?.isp || "",
          org: json.connection?.org || "",
          asn: json.connection?.asn ? `AS${json.connection.asn}` : "",
        };
      }
    }
  } catch {
    // Next provider
  }

  // 2. ipapi.co (HTTPS, no key)
  try {
    const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      headers: { "User-Agent": "athx-security-scanner/1.0" },
      signal: AbortSignal.timeout(3500),
    });
    if (res.ok) {
      const json = await res.json();
      if (json && !json.error && typeof json.latitude === "number" && typeof json.longitude === "number") {
        return {
          ip: json.ip || ip,
          host,
          city: json.city || "",
          region: json.region || "",
          country: json.country_name || "",
          countryCode: json.country_code || "",
          lat: json.latitude,
          lon: json.longitude,
          isp: json.org || "",
          org: json.org || "",
          asn: json.asn || "",
        };
      }
    }
  } catch {
    // Next provider
  }

  // 3. freeipapi.com (HTTPS, no key)
  try {
    const res = await fetch(`https://freeipapi.com/api/json/${encodeURIComponent(ip)}`, {
      signal: AbortSignal.timeout(3500),
    });
    if (res.ok) {
      const json = await res.json();
      if (json && typeof json.latitude === "number" && typeof json.longitude === "number") {
        return {
          ip: json.ipAddress || ip,
          host,
          city: json.cityName || "",
          region: json.regionName || "",
          country: json.countryName || "",
          countryCode: json.countryCode || "",
          lat: json.latitude,
          lon: json.longitude,
          isp: "",
          org: "",
          asn: "",
        };
      }
    }
  } catch {
    // Next provider
  }

  // 4. ip-api.com (HTTP fallback)
  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,countryCode,regionName,city,lat,lon,isp,org,as,query`,
      { signal: AbortSignal.timeout(3500) },
    );
    if (res.ok) {
      const json = await res.json();
      if (json && json.status === "success") {
        return {
          ip: json.query || ip,
          host,
          city: json.city || "",
          region: json.regionName || "",
          country: json.country || "",
          countryCode: json.countryCode || "",
          lat: json.lat,
          lon: json.lon,
          isp: json.isp || "",
          org: json.org || "",
          asn: json.as || "",
        };
      }
    }
  } catch {
    // Exhausted all providers
  }

  return null;
};

const resolveTargetGeo = async (targetUrl) => {
  const host = extractHostname(targetUrl);
  if (!host) return null;

  const cached = geoCache.get(host);
  if (cached && Date.now() - cached.ts < GEO_CACHE_TTL_MS) {
    return cached.data;
  }

  const ip = await resolveIpv4(host);
  if (!ip) {
    return {
      ip: "Unresolved",
      host,
      city: "DNS Unresolved",
      region: "",
      country: "",
      countryCode: "",
      lat: null,
      lon: null,
      isp: "",
      org: "",
      asn: "",
    };
  }

  if (isPrivateIp(ip)) {
    const localResult = {
      ip,
      host,
      city: "Local / Private Network",
      region: "",
      country: "Local",
      countryCode: "LOC",
      lat: null,
      lon: null,
      isp: "Private Network",
      org: "Localhost",
      asn: "",
    };
    geoCache.set(host, { ts: Date.now(), data: localResult });
    return localResult;
  }

  const geo = await lookupGeoByIp(ip, host);
  if (geo && typeof geo.lat === "number" && typeof geo.lon === "number") {
    geoCache.set(host, { ts: Date.now(), data: geo });
    return geo;
  }

  return {
    ip,
    host,
    city: "Location unavailable",
    region: "",
    country: "",
    countryCode: "",
    lat: null,
    lon: null,
    isp: "",
    org: "",
    asn: "",
  };
};

module.exports = {
  resolveTargetGeo,
  extractHostname,
};
