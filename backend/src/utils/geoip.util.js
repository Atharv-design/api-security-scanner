const dns = require("dns");
const net = require("net");
const tls = require("tls");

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

const probeDnsRecords = async (host) => {
  if (!host || net.isIP(host)) return { a: [], mx: [], ns: [] };
  const [aRes, mxRes, nsRes] = await Promise.allSettled([
    dns.promises.resolve4(host),
    dns.promises.resolveMx(host),
    dns.promises.resolveNs(host),
  ]);
  return {
    a: aRes.status === "fulfilled" ? aRes.value.slice(0, 3) : [],
    mx: mxRes.status === "fulfilled" ? mxRes.value.slice(0, 2).map((m) => m.exchange) : [],
    ns: nsRes.status === "fulfilled" ? nsRes.value.slice(0, 2) : [],
  };
};

const detectCdnFromHeaders = (headers) => {
  if (!headers) return "";
  if (headers.get("cf-ray") || (headers.get("server") || "").toLowerCase().includes("cloudflare")) return "Cloudflare";
  if (headers.get("x-vercel-id") || (headers.get("server") || "").toLowerCase().includes("vercel")) return "Vercel Edge";
  if (headers.get("x-amz-cf-id") || (headers.get("via") || "").toLowerCase().includes("cloudfront")) return "AWS CloudFront";
  if (headers.get("x-served-by") && (headers.get("via") || "").toLowerCase().includes("varnish")) return "Fastly";
  if (headers.get("x-azure-ref")) return "Azure Front Door";
  return "";
};

const probeHttpFingerprint = async (targetUrl) => {
  try {
    const url = /^https?:\/\//i.test(targetUrl) ? targetUrl : `https://${targetUrl}`;
    const res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(2500),
    });
    const server = res.headers.get("server") || res.headers.get("x-powered-by") || "";
    const cdn = detectCdnFromHeaders(res.headers);
    return { server, cdn };
  } catch {
    return { server: "", cdn: "" };
  }
};

const probeTlsCertificate = (host) =>
  new Promise((resolve) => {
    if (!host || net.isIP(host)) return resolve(null);
    let settled = false;
    const done = (val) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };
    const socket = tls.connect(
      { host, port: 443, servername: host, rejectUnauthorized: false },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const protocol = socket.getProtocol() || "";
          if (cert && cert.valid_to) {
            const validToMs = new Date(cert.valid_to).getTime();
            const daysRemaining = Math.max(0, Math.round((validToMs - Date.now()) / 86400000));
            const issuer = cert.issuer?.O || cert.issuer?.CN || "";
            done({ issuer, validTo: cert.valid_to, daysRemaining, protocol });
          } else {
            done(null);
          }
        } catch {
          done(null);
        } finally {
          socket.end();
        }
      },
    );
    socket.setTimeout(2500, () => {
      socket.destroy();
      done(null);
    });
    socket.on("error", () => done(null));
  });

const resolveTargetGeo = async (targetUrl) => {
  const host = extractHostname(targetUrl);
  if (!host) return null;

  const cached = geoCache.get(host);
  if (cached && Date.now() - cached.ts < GEO_CACHE_TTL_MS) {
    return cached.data;
  }

  const [ip, dnsRecords, httpFp, tlsCert] = await Promise.all([
    resolveIpv4(host),
    probeDnsRecords(host),
    probeHttpFingerprint(targetUrl),
    probeTlsCertificate(host),
  ]);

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
      server: httpFp.server,
      cdn: httpFp.cdn,
      dns: dnsRecords,
      tls: tlsCert,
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
      server: httpFp.server,
      cdn: httpFp.cdn,
      dns: dnsRecords,
      tls: tlsCert,
    };
    geoCache.set(host, { ts: Date.now(), data: localResult });
    return localResult;
  }

  const geo = await lookupGeoByIp(ip, host);
  if (geo && typeof geo.lat === "number" && typeof geo.lon === "number") {
    const enriched = {
      ...geo,
      server: httpFp.server,
      cdn: httpFp.cdn,
      dns: dnsRecords,
      tls: tlsCert,
    };
    geoCache.set(host, { ts: Date.now(), data: enriched });
    return enriched;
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
    server: httpFp.server,
    cdn: httpFp.cdn,
    dns: dnsRecords,
    tls: tlsCert,
  };
};

module.exports = {
  resolveTargetGeo,
  extractHostname,
};
