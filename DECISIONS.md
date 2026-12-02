# 🏛️ Architectural Decisions & Trade-Offs (DECISIONS.md)

> **Project:** ATHX Security — Autonomous Enterprise AI API Security & DAST Platform  
> **Author:** Atharv Gupta  
> **Purpose:** Detailed rationale behind every core architectural, infrastructure, and engineering choice made in the platform, along with alternative analyses and interview communication scripts.

---

## 📑 Table of Contents

1. [Task Queue & Async Processing: BullMQ + Redis vs In-Process vs RabbitMQ/Kafka](#1-task-queue--async-processing-bullmq--redis)
2. [Authentication & Session Architecture: JWT + Refresh Token Rotation vs Server Sessions](#2-authentication--session-architecture-jwt--refresh-tokens)
3. [Backend Framework: Node.js 24 + Express 5 vs NestJS vs FastAPI](#3-backend-framework-nodejs--express-5)
4. [Database & Data Modeling: MongoDB Atlas + Mongoose vs PostgreSQL](#4-database--data-modeling-mongodb-atlas)
5. [DAST Scan Execution Engine: 52-Probe Parallel Execution vs Sequential vs OWASP ZAP CLI](#5-dast-scan-execution-engine-52-probe-parallel-architecture)
6. [Threat Intelligence Strategy: Parallel Multi-Source Fanout (`Promise.allSettled`) + Catalog Fallback](#6-threat-intelligence-orchestration--resilience)
7. [AI & RAG Architecture: Multi-Agent Consensus + Hybrid LLM Adapters vs Single Prompt LLM](#7-ai--rag-copilot-multi-agent-system)
8. [Real-Time Telemetry: Socket.IO (Event Emitters & Rooms) vs Polling vs SSE](#8-real-time-telemetry-socketio-with-rooms)
9. [Frontend Client Architecture: React 19 + Vite 8 + CSS Root Variable Theme Engine vs Next.js](#9-frontend-architecture-react-19--vite--dynamic-theme-engine)
10. [Reporting & Document Generation: Headless PDFKit/Puppeteer + Multi-Format Exporters](#10-reporting--document-generation-engine)

---

## 1. Task Queue & Async Processing: BullMQ + Redis

### 🔍 Kya use kiya?
- **BullMQ** on top of **Redis (ioredis)** with configurable concurrency (`QUEUE_CONCURRENCY=3`), exponential backoff retries (`attempts: 2`, `backoff: 3000ms`), and a **Zero-Downtime In-Process Fallback Engine** (`redis.client.js` graceful degradation).

### 💡 Kyun use kiya?
- DAST scans are **I/O heavy and long-running** (network probing, TLS handshakes, fuzzing take 15s to 3 minutes).
- If scans run synchronously inside the Express HTTP request-response cycle, the HTTP connection would **time out (e.g. Render/Cloudflare 30s-100s timeout)**, memory would spike, and the Node.js event loop would get bottlenecked.
- BullMQ provides:
  1. **Job persistence & state management:** `waiting`, `active`, `completed`, `failed`, `delayed`.
  2. **Worker sandboxing:** Decouples the web server from execution workers.
  3. **Real-time job progress telemetry:** `job.updateProgress(percent)` pushes live progress ticks over WebSockets.
  4. **Graceful Fallback:** If Redis is down (e.g. local dev or free-tier deployment without Redis addon), our custom client detects failure and switches smoothly to an asynchronous in-process queue runner without crashing the app.

### ⚖️ Alternatives kya the?
| Alternative | Kyun reject kiya / Trade-off |
|---|---|
| **RabbitMQ / AMQP** | High operational complexity. Requires Erlang VM, heavy consumer management, and overkill for job-based polling/progress updates in a Node.js ecosystem. |
| **Apache Kafka** | Kafka is an append-only event streaming log, not a priority task queue. It does not natively support individual job progress tracking, single-job retries, or delayed execution without building complex topic topologies. |
| **Pure In-Process (`setTimeout` / `setImmediate`)** | Loss of state on server restart/crash, zero visibility across server instances, no rate-limiting or concurrency throttling. (Used only as zero-dependency fallback). |

### 🎙️ Interview mein kaise explain karu?
> *"Humara scanner 52 dynamic probes execute karta hai jo network I/O intensive hain aur 30-120 seconds le sakte hain. Isko HTTP request ke andar rakhne se Cloudflare ya reverse proxy 504 Gateway Timeout de deta aur event loop chok ho jata.*  
> *Isliye maine **BullMQ on Redis** use kiya. Request aate hi hum scan record banate hain MongoDB mein aur job BullMQ mein push karke instant `201 Accepted` return kar dete hain with `scanId`.*  
> *Worker thread isolated environment mein scan run karta hai, `job.updateProgress()` se percentage emit karta hai jo Socket.IO se client tak jaati hai. Agar Redis unreachable ho jaye, toh system gracefully degrade ho ke in-process async queue pe shift ho jata hai bina crash huye."*

---

## 2. Authentication & Session Architecture: JWT + Refresh Tokens

### 🔍 Kya use kiya?
- **Dual-Token JWT Architecture:** Short-lived **Access Token** (15 mins, signed with `JWT_ACCESS_SECRET`) + Long-lived **Refresh Token** (7 days, signed with `JWT_REFRESH_SECRET`).
- **Hashed Token Storage in MongoDB:** Refresh tokens are hashed via `bcrypt (cost 12)` and stored in an array inside the User document to support multi-device sessions and instant revocation (`logout`, `logoutAll`).
- **Firebase OAuth Integration:** Google Sign-In on client verified and exchanged for backend dual-JWT credentials.

### 💡 Kyun use kiya?
- **Stateless Verification:** Microservices / routes can verify access tokens instantly via cryptographic signature (`jwt.verify`) without querying the database on every single API request.
- **Security & Revocation Control:** If an access token leaks, its blast radius is limited to 15 minutes. Refresh tokens are hashed in the DB, so even if the MongoDB database gets dumped, attackers cannot impersonate users without the raw secret.
- **Socket.IO Integration:** WebSocket handshakes require authentication; JWT can be passed in `socket.handshake.auth.token` for instantaneous connection authorization.

### ⚖️ Alternatives kya the?
| Alternative | Kyun reject kiya / Trade-off |
|---|---|
| **Server-side Stateful Sessions (Express-Session + Redis Store)** | Har HTTP request and Socket connection pe Redis lookup mandatory ho jata hai. Horizontal scaling mein session serialization and stickiness complexity badh jati hai. |
| **Single Long-Lived JWT (e.g. 30 days)** | Huge security vulnerability. Agar token leak ho gaya ya user ka account compromise ho gaya, token expire hone tak attacker ko block karne ka koi clean way nahi hota without maintaining a token blacklist. |

### 🎙️ Interview mein kaise explain karu?
> *"Maine **Dual-Token JWT strategy with Refresh Token Rotation and Hashing** implement kiya hai. Access token 15 minutes ke liye valid hota hai jo lightweight stateless verification allow karta hai.*  
> *Refresh token 7 days ke liye hota hai aur DB mein raw text ke bajay **bcrypt hash** ke roop mein store hota hai. Jab client token refresh karta hai, hum hash compare karte hain. Isse do faayde hain: multi-device login manage hota hai, user 'Logout All Devices' kar sakta hai, aur database leak hone par bhi plain refresh token expose nahi hota."*

---

## 3. Backend Framework: Node.js 24 + Express 5

### 🔍 Kya use kiya?
- **Node.js v24 (LTS)** with **Express 5.x**.
- Modern Express 5 features: Native Promise error handling in route handlers, improved router matching, `express.json({ limit: "50mb" })` for heavy payload handling.
- Comprehensive middleware pipeline: `helmet` (CORS/CSP security), `compression` (gzip), `cors` (whitelist-based dynamic validator), `express-rate-limit` (tiered IP & Auth limiting), and `morgan` + custom `requestLogger`.

### 💡 Kyun use kiya?
- DAST scanning and Threat Intelligence aggregation is **90% Network I/O bound** (making HTTP requests, parsing responses, checking TLS certificates, DNS queries). Node.js's non-blocking, event-driven async model handles hundreds of concurrent network requests per second with negligible memory footprint compared to multi-threaded runtimes.
- Express 5 natively catches rejected promises in async route handlers without needing `express-async-errors` or wrapping every controller in `try/catch` boilerplate.

### ⚖️ Alternatives kya the?
| Alternative | Kyun reject kiya / Trade-off |
|---|---|
| **NestJS (TypeScript)** | Heavy OOP boilerplate, rigid dependency injection container, and unnecessary overhead for a project where speed of scanner development and micro-pipeline flexibility were top priorities. |
| **Python FastAPI** | While Python has great AI libraries, its async network I/O throughput in high-concurrency scraping/crawling is lower than Node.js libuv event loop. We call AI APIs via SDKs, so Node.js gives superior WebSocket and worker performance. |
| **Go (Golang)** | Outstanding raw speed and goroutines, but slower development velocity for rich AST parsing, dynamic JSON manipulation, RAG knowledge graph manipulation, and templating compared to the JavaScript ecosystem. |

### 🎙️ Interview mein kaise explain karu?
> *"Humara backend primarily **I/O bound orchestration** hai — 52 probes ko parallel dispatch karna, external threat APIs se data fetch karna, aur WebSocket stream chalana. Node.js ka `libuv` event loop is scenario ke liye optimal hai.*  
> *Maine Express 5 use kiya kyunki isme native async error propagation hai, router performance better hai, aur humne enterprise middleware pipeline banayi hai jisme rate-limiting, CORS origin validation, helmet security headers, aur payload compression built-in hai."*

---

## 4. Database & Data Modeling: MongoDB Atlas + Mongoose

### 🔍 Kya use kiya?
- **MongoDB Atlas** with **Mongoose ODM**.
- Key schemas: `User`, `Scan`, `Vulnerability`, `Report`, `Inventory`, `Team`, `Setting`, `CustomAgent`.
- Optimized indexing on `{ userId: 1, createdAt: -1 }`, `{ scanId: 1 }`, `{ cveId: 1 }`.
- Extensive use of **MongoDB Aggregation Pipelines** (`$match`, `$group`, `$dateToString`, `$facet`) for dashboard KPIs, heatmaps, MTTR (Mean Time to Remediate), and 6-month vulnerability trend charts.

### 💡 Kyun use kiya?
- **Polymorphic / Flexible Schema for Vulnerabilities:** Security findings vary drastically across 52 categories. A SQL injection finding has `vulnerableParameter`, `exploitPayload`, and `databaseEngine`, whereas an SSL finding has `certificateExpiry`, `cipherSuite`, and `weakProtocols`. MongoDB's document model allows flexible nested metadata without complex multi-table SQL joins.
- **Fast Writes & Nested Telemetry:** Scan runs record dynamic pipeline stage metrics (`pipelineStages` array with durations and items processed). Storing this in document format allows atomic updates and single-query fetches for scan summary views.

### ⚖️ Alternatives kya the?
| Alternative | Kyun reject kiya / Trade-off |
|---|---|
| **PostgreSQL (Relational)** | Would require complex normalization (`scans`, `scan_stages`, `vulnerabilities`, `vulnerability_metadata`, `remediation_steps`, `references`) requiring 5-6 table JOINs per scan fetch, or extensive use of `JSONB` columns which defeats the pure relational paradigm. |
| **DynamoDB (NoSQL Key-Value)** | Weak aggregation capabilities. Complex dashboard analytics (monthly vulnerability trends, category risk distribution, leaderboard ranking) would require ETL to Elasticsearch or Athena. |

### 🎙️ Interview mein kaise explain karu?
> *"Security scanner findings inherently **polymorphic aur schema-agnostic** hote hain. Har finding ka payload alag hota hai — kisi mein HTTP headers hote hain, kisi mein exploit payloads, kisi mein AST paths. MongoDB ka document model hume JSON-like nested findings directly store karne ki flexibility deta hai bina schema migrations ke.*  
> *Saath hi, humne dashboard analytics ke liye powerful **Aggregation Pipelines** likhe hain jo single database query mein MTTR, risk scores, monthly trends, aur severity breakdowns compute karte hain."*

---

## 5. DAST Scan Execution Engine: 52-Probe Parallel Architecture

### 🔍 Kya use kiya?
- Custom modular scanner engine featuring **52 independent security probes** categorized across Injection, Auth & Access, Headers & Config, Data Exposure, Advanced Injection, Network, API Specific, and Discovery.
- **Parallel Fan-out via `Promise.all` with individual Error Boundaries:** Every probe is wrapped in a try/catch error boundary (`runScanner`). A failure in the gRPC scanner or LDAP probe never crashes the overall scan pipeline.
- **Configurable Scan Profiles:** `Full Security Audit` (52 probes + crawler), `API Vulnerability Audit` (API-centric probes), `Quick Header Verification` (passive & fast).
- **Automated Web Crawler & JS AST Parser:** Discovers hidden routes, API endpoints, and query parameters before active fuzzing.

### 💡 Kyun use kiya?
- **Speed & Latency:** If 52 probes ran sequentially, each taking 1-2 seconds, a single scan would take **2-3 minutes**. By firing them concurrently via `Promise.all`, total scan duration is bounded by the slowest probe (typically **8-15 seconds**).
- **Fault Isolation:** Individual target endpoints might block or reset TCP connections for certain payloads. Wrapping each probe ensures resilient degradation — failed probes log errors to telemetry while successful probes generate verified findings.

### ⚖️ Alternatives kya the?
| Alternative | Kyun reject kiya / Trade-off |
|---|---|
| **Wrapping OWASP ZAP / Nikto CLI via child_process** | Heavy memory footprint (ZAP needs 2GB+ Java VM), slow startup time, rigid CLI output parsing, impossible to run efficiently in serverless/micro-container environments like Render/Vercel. |
| **Sequential Scanning Pipeline** | Completely unusable UX due to high wait times. |

### 🎙️ Interview mein kaise explain karu?
> *"Humara scanner monolithic tool ka wrapper nahi hai, balki **52 specialized native probes** ka micro-engine hai. Maine isme **Parallel Fan-out with Fault Isolation** pattern implement kiya hai.*  
> *Har scanner ek isolated async function hai jo real HTTP requests dispatch karta hai. Hum `Promise.all` ke through inhein parallel run karte hain jisse scan time 2 minute se ghat kar 10-15 second ho jata hai. Agar target kisi specific probe (jaise LDAP) ko block ya reject karta hai, toh woh individual probe error boundary mein handle ho jati hai aur baaki 51 scanners uninterrupted complete hote hain."*

---

## 6. Threat Intelligence Orchestration & Resilience

### 🔍 Kya use kiya?
- **Multi-Source Fan-out (`Promise.allSettled`)**: Queries **Vulners**, **Shodan**, and **VirusTotal** in parallel with strict network timeouts (`withTimeout(..., 8000ms)`).
- **Authoritative NVD NIST Enrichment:** Asynchronously fetches CVSS v3.1 base metrics and CWE mappings from the National Vulnerability Database.
- **Local Catalog Fallback (8,137+ Pre-indexed CVEs):** If third-party APIs fail, rate-limit, or time out, the system falls back instantly with **zero latency** to an internal vulnerability catalog (`vulnerability.factory.js`).
- **Deduplication Engine:** Merges findings by CVE ID and Title, prioritizing live threat feeds over static catalog definitions.

### 💡 Kyun use kiya?
- Third-party threat intelligence APIs (Shodan, Vulners, VirusTotal) are notoriously prone to rate-limits (HTTP 429), network latency, and API key quota exhaustion.
- `Promise.allSettled` guarantees that one slow or failing third-party API never aborts or stalls the entire threat intelligence pipeline.
- The internal catalog guarantees that users always receive valid, actionable threat reports even during complete external network outages.

### ⚖️ Alternatives kya the?
| Alternative | Kyun reject kiya / Trade-off |
|---|---|
| `Promise.all` across external APIs | Fails fast on the first rejected promise — if Shodan hits a 429 rate limit, Vulners and VirusTotal results are discarded. |
| Synchronous NVD NIST blocking | NVD API rate limits without API keys (5 requests / 30s) would block the scan response by 10-20 seconds. We made NVD enrichment non-blocking background task. |

### 🎙️ Interview mein kaise explain karu?
> *"External threat intel APIs unreliable aur rate-limited ho sakti hain. Isliye maine **Resilient Aggregator Pattern** design kiya:*  
> *1. Shodan, Vulners aur VirusTotal ko `Promise.allSettled` ke saath 8-second strict timeout wrapper mein parallel call karte hain.*  
> *2. Agar koi API fail ya timeout hoti hai, toh system bina kisi network delay ke humare **8,137+ internal CVE catalog** se fallback data inject kar deta hai.*  
> *3. Results ko CVE ID pe deduplicate karke NVD NIST se CVSS v3.1 authoritative score background mein enrich karte hain bina user ko wait karaye."*

---

## 7. AI & RAG Copilot: Multi-Agent System

### 🔍 Kya use kiya?
- **Multi-Agent Architecture:** Specialized autonomous agents with distinct personas and responsibilities:
  - `PlannerAgent`: Analyzes scope and devises attack/audit strategies.
  - `SecurityAgent` & `PentestingAgent`: Technical vulnerability validation.
  - `FixAgent` & `CodeReviewAgent`: Generates drop-in code patches (Node.js/Express, Python, Java).
  - `JudgeAgent` / `CriticEvaluator`: Self-reflection and hallucination verification.
- **RAG (Retrieval-Augmented Generation) Pipeline:** Past scan history + OWASP/CWE taxonomy in an in-memory vector store + DAG Knowledge Graph.
- **Multi-Provider LLM Fallback Adapter:** Google Gemini 2.5 Flash → Groq LPU (Ultra-low latency Llama-3) → OpenRouter → Mock Adapter.

### 💡 Kyun use kiya?
- Single generic LLM prompts often hallucinate security exploit steps and produce unvalidated code fixes.
- Multi-agent collaboration with a **Critic Evaluator** ensures that code patches are syntax-validated and security-checked before being presented to developers.
- Multi-provider fallback prevents system outages when a specific LLM provider faces API downtime or quota limits.

### ⚖️ Alternatives kya the?
| Alternative | Kyun reject kiya / Trade-off |
|---|---|
| **Direct OpenAI / ChatGPT API Calls** | Single point of failure, higher latency, vendor lock-in, and lack of specialized domain context (past scans and CWE graph). |
| **Heavy Python LangChain / LlamaIndex Server** | Added microservice infrastructure complexity, double network hops, and high memory usage. We implemented a clean, tailored RAG pipeline in Node.js. |

### 🎙️ Interview mein kaise explain karu?
> *"Humara AI Copilot single prompt wrapper nahi hai, balki **Multi-Agent RAG System** hai. Maine **Adapter Pattern** use kiya hai jisme primary LLM Google Gemini Flash hai, with instant fallback to Groq LPU and OpenRouter.*  
> *Jab user query karta hai, RAG pipeline past scan findings aur OWASP knowledge graph se relevant context extract karta hai. `FixAgent` code patch banata hai aur `CriticEvaluator` hallucination check karta hai before rendering code diffs aur attack diagrams on the UI."*

---

## 8. Real-Time Telemetry: Socket.IO with Rooms

### 🔍 Kya use kiya?
- **Socket.IO** server integrated directly with the Node.js HTTP server.
- **Room-Based Architecture:**
  - `scan:${scanId}`: Emits real-time progress percentages (`scan:progress`), probe start/complete logs (`scan:log`), and discovered findings (`scan:vulnerability`).
  - `user:${userId}`: Emits global dashboard updates (`dashboard:update`) and queue metrics (`queue:update`).
- **Connection Handshake Auth:** JWT verification in `socket.auth.middleware.js` to ensure clients can only join rooms belonging to their tenant/user ID.

### 💡 Kyun use kiya?
- Security scans have dynamic, step-by-step progress. Real-time feedback eliminates user anxiety ("Is the scanner stuck?").
- Room segmentation prevents event leakage across different users and prevents unnecessary network broadcast overhead.

### ⚖️ Alternatives kya the?
| Alternative | Kyun reject kiya / Trade-off |
|---|---|
| **Short Polling (`setInterval` every 2s)** | Enormous database and CPU load (hundreds of HTTP requests per active scan), latency delay between ticks, and stale data. |
| **Server-Sent Events (SSE)** | Unidirectional only (server → client). Harder to manage bidirectional heartbeats, room multiplexing, and reconnection state across network drops compared to Socket.IO. |

### 🎙️ Interview mein kaise explain karu?
> *"Scan execution ke dauran live feedback dene ke liye maine **Socket.IO Room Pattern** choose kiya. Client jab scan start karta hai, woh `scan:${scanId}` room join kar leta hai.*  
> *Worker thread har scanner ke start aur finish hone par granular events emit karta hai (`scan:log`, `scan:progress`). Isse server pe zero polling load hota hai aur frontend pe live terminal stream aur visual progress bar smoothly update hoti hai."*

---

## 9. Frontend Architecture: React 19 + Vite + Dynamic Theme Engine

### 🔍 Kya use kiya?
- **React 19** with **Vite 8** for sub-second HMR and optimized production bundling.
- **State Management & Routing:** React Router v7, Context API (`AuthContext`, `ThemeContext`), and custom hooks (`useSocket`, `useScans`).
- **Interactive Visualizations:** `ReactFlow` for interactive attack DAG graphs, `Framer Motion` for smooth 60fps animations, `Lucide React` for consistent iconography.
- **Zero-Reload CSS Variable Theme Engine:** 4 distinct themes (Cyber Dark, Slate, Emerald, Purple). Settings change fires `athx-settings-updated` which mutates CSS `:root` variables in real time without refreshing the page.

### 💡 Kyun use kiya?
- Fast, responsive Single Page Application (SPA) experience suitable for interactive dashboards and live terminal streaming.
- CSS root variable mutation ensures instant theme switching across all 100+ components with zero DOM re-render overhead.

### ⚖️ Alternatives kya the?
| Alternative | Kyun reject kiya / Trade-off |
|---|---|
| **Next.js (App Router / SSR)** | The application is a private, authenticated security dashboard with heavy WebSocket communication. Server-Side Rendering (SSR) adds hosting complexity, cold starts, and zero SEO benefit for private enterprise portals. |
| **Redux Toolkit** | Unnecessary boilerplate for this application size. React Context + custom WebSocket event listeners provide cleaner, reactive state management. |

### 🎙️ Interview mein kaise explain karu?
> *"Frontend ek high-performance Single Page Application hai built with **React 19 and Vite 8**. Dashboard mein heavy real-time data flow hota hai, isliye humne modular components aur custom Socket hooks use kiye.*  
> *Theme customization ke liye maine CSS `:root` custom properties engine banaya hai jo bina entire component tree re-mount kiye site-wide colors, borders aur glows dynamically update kar deta hai."*

---

## 10. Reporting & Document Generation Engine

### 🔍 Kya use kiya?
- **Multi-Format Export Pipeline (`export.service.js` & `pdfReport.service.js`)**:
  - **Executive PDF:** Formatted via PDFKit / Puppeteer with CVSS scorecards, severity distributions, and executive summaries.
  - **Machine-Readable Exports:** JSON and OpenAPI 3.0 YAML for CI/CD integration.
  - **Spreadsheet & Compliance:** CSV export for audit teams.

### 💡 Kyun use kiya?
- Security audits are useless if they cannot be shared with stakeholders (C-level executives need high-level PDF summaries, developers need JSON/CWE details, compliance teams need CSV spreadsheets).

### ⚖️ Alternatives kya the?
| Alternative | Kyun reject kiya / Trade-off |
|---|---|
| **Client-Side PDF Generation (`html2canvas` / `jsPDF`)** | Produces blurry raster images, breaks on multi-page tables, and depends on client browser rendering engine. Server-side PDFKit ensures pixel-perfect, deterministic PDF generation. |

### 🎙️ Interview mein kaise explain karu?
> *"Security platform ka output report hota hai. Maine backend pe **Multi-Format Exporter** banaya hai jo same scan model ko multiple audiences ke liye format karta hai — C-level ke liye PDFKit executive summary, DevOps ke liye OpenAPI/JSON specs, aur compliance auditors ke liye CSV."*

---

## 📊 Summary Architecture Matrix

| Decision Area | Selected Technology | Primary Alternative | Deciding Factor |
|---|---|---|---|
| **Async Task Engine** | BullMQ + Redis | In-Process / RabbitMQ | Decoupled workers, retry backoff, WebSocket progress ticks |
| **Auth Strategy** | Dual JWT (Bcrypt Hashed Refresh) | Server Sessions | Stateless API verification + secure multi-device revocation |
| **DAST Engine** | 52 Parallel Async Probes | ZAP CLI / Sequential | 10x latency reduction, isolated error boundaries |
| **Threat Intel** | `Promise.allSettled` + Catalog Fallback | Blocking sequential APIs | Zero-latency fallback, immune to 3rd-party 429 errors |
| **Realtime Transport** | Socket.IO Rooms | HTTP Polling | Zero database query spam, sub-50ms log streaming |
| **AI Layer** | Multi-Agent RAG + Critic Evaluator | Single LLM Prompt | Elimination of hallucinations & verifiable code patches |
