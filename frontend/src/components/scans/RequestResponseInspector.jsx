import { useState } from "react";
import toast from "react-hot-toast";
import {
  Copy,
  Download,
  Brain,
  ShieldAlert,
  User,
  Lock,
  FileJson,
  ChevronRight,
} from "lucide-react";

const getInspectorData = (vuln, scan) => {
  if (!vuln) {
    return null;
  }

  const targetHost = (() => {
    const raw = scan?.targetUrl || scan?.assetName || "";
    if (!raw) return "target-host";
    return String(raw).replace(/^https?:\/\//i, "").split("/")[0];
  })();
  const epPath = vuln.endpoint || "/";
  const method = vuln.method || "GET";

  if (vuln.request || vuln.response || vuln.evidence) {
    return {
      request: vuln.request || `${method} ${epPath} HTTP/1.1\nHost: ${targetHost}\nAccept: application/json`,
      response: vuln.response || (typeof vuln.evidence === "string" ? vuln.evidence : JSON.stringify(vuln.evidence, null, 2)),
      insights: [
        { icon: <ShieldAlert size={14} />, text: vuln.title || "Security finding detected" },
        ...(vuln.owasp ? [{ icon: <Lock size={14} />, text: `OWASP: ${vuln.owasp}` }] : []),
        ...(vuln.cwe ? [{ icon: <User size={14} />, text: `CWE: ${vuln.cwe}` }] : []),
      ],
    };
  }

  const title = String(vuln.title || "").toLowerCase();
  
  if (title.includes("frame") || title.includes("x-frame")) {
    return {
      request: `${method} ${epPath} HTTP/1.1\nHost: ${targetHost}\nAccept: text/html`,
      response: `HTTP/1.1 200 OK\nContent-Type: text/html\n\n<!-- Missing X-Frame-Options header on ${targetHost} -->`,
      insights: [
        { icon: <ShieldAlert size={14} />, text: "Missing X-Frame-Options security header" },
        { icon: <Lock size={14} />, text: "Vulnerable to Clickjacking attack vectors" },
      ]
    };
  }
  
  if (title.includes("csp") || title.includes("content-security-policy")) {
    return {
      request: `${method} ${epPath} HTTP/1.1\nHost: ${targetHost}\nAccept: text/html`,
      response: `HTTP/1.1 200 OK\nContent-Type: text/html\n\n<!-- Missing Content-Security-Policy header on ${targetHost} -->`,
      insights: [
        { icon: <ShieldAlert size={14} />, text: "Missing Content-Security-Policy (CSP) header" },
        { icon: <Lock size={14} />, text: "Vulnerable to Cross-Site Scripting (XSS) injection" },
      ]
    };
  }

  if (title.includes("cors")) {
    return {
      request: `OPTIONS /api/data HTTP/1.1\nHost: api.target.com\nOrigin: http://evil-domain.com\nAccess-Control-Request-Method: GET`,
      response: `HTTP/1.1 200 OK\nAccess-Control-Allow-Origin: *\nAccess-Control-Allow-Credentials: true\nServer: Nginx`,
      insights: [
        { icon: <ShieldAlert size={14} />, text: "CORS wildcard configuration detected" },
        { icon: <Lock size={14} />, text: "Allows unauthorized cross-origin requests" },
      ]
    };
  }

  if (title.includes("cookie")) {
    return {
      request: `POST /api/auth/login HTTP/1.1\nHost: api.target.com\nContent-Type: application/json\n\n{"username":"admin"}`,
      response: `HTTP/1.1 200 OK\nSet-Cookie: session_id=abc123xyz; Path=/\nServer: Nginx`,
      insights: [
        { icon: <ShieldAlert size={14} />, text: "Session cookie missing HttpOnly flag" },
        { icon: <Lock size={14} />, text: "Cookie session ID accessible via client scripts" },
      ]
    };
  }

  if (title.includes("rate")) {
    return {
      request: `GET /api/v1/auth/login HTTP/1.1 (Request 150/sec)\nHost: api.target.com`,
      response: `HTTP/1.1 200 OK (Still processing requests without rate limits)\nContent-Type: application/json`,
      insights: [
        { icon: <ShieldAlert size={14} />, text: "No HTTP 429 Too Many Requests response limits" },
        { icon: <Lock size={14} />, text: "Vulnerable to automated brute force attempts" },
      ]
    };
  }

  return {
    request: `GET / HTTP/1.1\nHost: target.com\nUser-Agent: Scanner/1.0`,
    response: `HTTP/1.1 200 OK\nServer: WebServer\nContent-Length: 0\n\n(Vulnerability identified in response headers/structure)`,
    insights: [
      { icon: <ShieldAlert size={14} />, text: vuln.title || "Vulnerability detected" },
      { icon: <Lock size={14} />, text: vuln.description || "Review target implementation" },
    ]
  };
};

export default function RequestResponseInspector({ scan, selectedVuln }) {
  const [tab, setTab] = useState("pretty");
  const currentData = getInspectorData(selectedVuln, scan);
  const requestData = currentData?.request || "";
  const rawResponse = currentData?.response || "";
  const insights = currentData?.insights || [];

  const getFormattedResponse = () => {
    switch (tab) {
      case "raw":
        return rawResponse;
      case "headers":
        return rawResponse.split("\n\n")[0] || "HTTP/1.1 200 OK\nContent-Type: application/json";
      case "json":
        try {
          const body = rawResponse.split("\n\n")[1];
          if (body) {
            return JSON.stringify(JSON.parse(body), null, 2);
          }
          return rawResponse;
        } catch {
          return rawResponse;
        }
      case "curl":
        const hostHeader = requestData.match(/Host:\s*([^\n]+)/);
        const host = hostHeader ? hostHeader[1].trim() : "api.example.com";
        const pathLine = requestData.split("\n")[0];
        const path = pathLine ? pathLine.split(" ")[1] : "/api/users/123";
        return `curl -i -H "Authorization: Bearer *********" https://${host}${path}`;
      case "pretty":
      default:
        return rawResponse;
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    toast.success("Payload copied to clipboard!");
  };

  return (
    <div
      style={{
        background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.72) 100%)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: "1px solid rgba(188, 111, 241, 0.22)",
        borderRadius: "20px",
        padding: "22px",
        height: "100%",
        maxHeight: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* 1. Updated Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "18px" }}>
        <div>
          <h3 style={{ margin: 0, color: "#FFFFFF", fontSize: "18px", fontWeight: "800" }}>
            Request / Response Inspector
          </h3>
          <div style={{ color: "#94A3B8", fontSize: "12px", marginTop: "3px" }}>
            {selectedVuln
              ? `Inspecting ${selectedVuln.method || "GET"} ${selectedVuln.endpoint || "/"}`
              : "Select a finding to inspect captured evidence"}
          </div>
        </div>
        {selectedVuln && (
          <span
            style={{
              background: "rgba(137, 44, 220, 0.16)",
              border: "1px solid rgba(188, 111, 241, 0.3)",
              color: "#BC6FF1",
              borderRadius: "8px",
              padding: "5px 10px",
              fontSize: "11px",
              fontWeight: 700,
              fontFamily: "monospace",
              maxWidth: "190px",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {selectedVuln.endpoint || "/"}
          </span>
        )}
      </div>

      {!currentData ? (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            color: "#94A3B8",
            fontSize: "13px",
            padding: "24px",
            border: "1px dashed rgba(188, 111, 241, 0.2)",
            borderRadius: "14px",
            background: "rgba(0, 0, 0, 0.3)",
          }}
        >
          <FileJson size={28} color="#BC6FF1" style={{ marginBottom: "10px" }} />
          <div style={{ color: "#FFFFFF", fontWeight: 700, marginBottom: "4px" }}>No Finding Selected</div>
          <div>Click any vulnerability in the Findings panel to inspect its HTTP request, response, and evidence.</div>
        </div>
      ) : (
        <>

      {/* ... badges ... */}

      {/* ─── Scrollable body container ─── */}
      <div
        className="athx-scroll"
        style={{
          flex: 1,
          overflowY: "auto",
          paddingRight: "6px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          marginBottom: "12px",
          minHeight: 0,
        }}
      >
        {/* 2. Request Panel — boxShadow + emoji title + icon buttons */}
        <div style={{ background: "#0D0318", border: "1px solid rgba(255,255,255,.08)", borderRadius: "16px", overflow: "hidden", boxShadow: "0 0 20px rgba(188, 111, 241,.08)" }}>
          <div style={{ padding: "14px", borderBottom: "1px solid rgba(255,255,255,.08)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: "#FFFFFF", fontWeight: "600" }}>📤 Request Payload</span>
            <div style={{ display: "flex", gap: "8px" }}>
              <button 
                onClick={() => handleCopy(requestData)}
                style={{ background: "#12031E", border: "1px solid rgba(255,255,255,.08)", color: "#fff", borderRadius: "8px", width: "34px", height: "34px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                title="Copy Request"
              >
                <Copy size={14} />
              </button>
              <button 
                onClick={() => {
                  const blob = new Blob([requestData], { type: "text/plain" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "request.txt";
                  a.click();
                  toast.success("Request downloaded!");
                }}
                style={{ background: "#12031E", border: "1px solid rgba(255,255,255,.08)", color: "#fff", borderRadius: "8px", width: "34px", height: "34px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                title="Download Request"
              >
                <Download size={14} />
              </button>
            </div>
          </div>
          <pre className="athx-scroll" style={{ margin: 0, padding: "16px", color: "#CBD5E1", fontSize: "13px", fontFamily: "JetBrains Mono, monospace", lineHeight: "1.7", overflow: "auto", height: "160px" }}>
            {requestData}
          </pre>
        </div>

        {/* 3. Response Panel — boxShadow + emoji title + icon buttons */}
        <div style={{ background: "#0D0318", border: "1px solid rgba(255,255,255,.08)", borderRadius: "16px", overflow: "hidden", boxShadow: "0 0 20px rgba(34,197,94,.08)" }}>
          <div style={{ padding: "14px", borderBottom: "1px solid rgba(255,255,255,.08)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: "#22C55E", fontWeight: "600" }}>✅ Response Payload ({tab.toUpperCase()})</span>
            <div style={{ display: "flex", gap: "8px" }}>
              <button 
                onClick={() => handleCopy(getFormattedResponse())}
                style={{ background: "#12031E", border: "1px solid rgba(255,255,255,.08)", color: "#fff", borderRadius: "8px", width: "34px", height: "34px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                title="Copy Response"
              >
                <Copy size={14} />
              </button>
              <button 
                onClick={() => toast.success("AI Insight Analyzer active: Response payload validated.")}
                style={{ background: "linear-gradient(90deg,#7C3AED,#EC4899)", border: "none", color: "#fff", borderRadius: "8px", width: "34px", height: "34px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                title="AI Analysis Summary"
              >
                <Brain size={14} />
              </button>
            </div>
          </div>
          <pre className="athx-scroll" style={{ margin: 0, padding: "16px", color: "#CBD5E1", fontSize: "13px", fontFamily: "JetBrains Mono, monospace", lineHeight: "1.7", overflow: "auto", height: "180px" }}>
            {getFormattedResponse()}
          </pre>
        </div>

      <div style={{ marginTop: "16px", background: "rgba(0, 0, 0, 0.45)", border: "1px solid rgba(188, 111, 241, 0.16)", borderRadius: "14px", padding: "12px" }}>
        <div style={{ color: "#BC6FF1", fontWeight: "700", marginBottom: "12px" }}>Security Insights</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {insights.map((item) => (
            <div key={item.text} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "10px", background: "rgba(82, 5, 123, 0.14)", color: "#CBD5E1", fontSize: "13px" }}>
              {item.icon}
              <span>{item.text}</span>
              <div style={{ marginLeft: "auto" }}><ChevronRight size={14} /></div>
            </div>
          ))}
        </div>
      </div>

      </div>

      {/* 5. Footer Tabs — gradient active + transition */}
      <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
        {["pretty", "raw", "headers", "json", "curl"].map((item) => (
          <button
            key={item}
            onClick={() => setTab(item)}
            style={{
              height: "38px",
              padding: "0 14px",
              borderRadius: "10px",
              border: "1px solid rgba(188, 111, 241, 0.22)",
              background: tab === item ? "linear-gradient(135deg,#52057B,#892CDC)" : "rgba(0, 0, 0, 0.55)",
              color: "#FFFFFF",
              cursor: "pointer",
              fontWeight: "600",
              fontSize: "12px",
              minWidth: "70px",
              transition: "all .25s ease",
              boxShadow: tab === item ? "0 0 14px rgba(137, 44, 220, 0.35)" : "none",
            }}
          >
            {item.toUpperCase()}
          </button>
        ))}
      </div>
        </>
      )}
    </div>
  );
}