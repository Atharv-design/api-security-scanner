# Weekly Internship Reports (Week 7 to Week 12)

**Intern's Name:** Atharv Gupta  
**Company/Organization Name:** Red Kross Research Foundation  
**Mentors:** Shivam Mittal, Ojas Satardekar, Piyush Babele  
**Project Name:** ATHX Security Scanner — Enterprise API Vulnerability Detection Platform  

---

## Weekly Internship Report (WEEK 7: 27-June-26 to 03-July-26)

**Intern's Name:** Atharv Gupta  
**Internship Week:** Week 7 (27-June-26 to 03-July-26)  
**Company/Organization Name:** Red Kross Research Foundation  
**Mentor's Name:** Shivam Mittal, Ojas Satardekar, Piyush Babele  
**Project Name:** ATHX Security Scanner — Enterprise API Vulnerability Detection Platform  

**Week Overview:**  
• Started full-scale core engineering of the ATHX API Security Scanner platform.  
• Setup Node.js, Express, and MongoDB backend with secure CORS and health checks.  
• Built Sprint 1 & 2 DAST execution engine to trigger live API vulnerability probes.  
• Developed the Scan Details Drawer to inspect live request/response payloads and findings.  
• Built the PDF Report Generator using Puppeteer for automated audit reports.  
• Deployed backend on Render and frontend on Vercel with SPA routing rewrite rules.  
• Created Axios API client services with production baseURL and timeout configs.  

**Learning Outcomes:**  
• Understood DAST testing principles, active payload fuzzing, and HTTP analysis.  
• Learned headless Puppeteer automation, print media styles, and PDF rendering.  
• Gained hands-on experience in full-stack cloud deployment on Vercel and Render.  
• Improved state synchronization between background scan jobs and React UI.  

**Challenges Faced:**  
• **Challenge:** Vercel threw 404 errors on page refresh for nested routes.  
  **Resolution:** Added `vercel.json` rewrite rule to redirect all routes to `/index.html`.  
• **Challenge:** Puppeteer generated blank PDFs due to pending fonts and icons.  
  **Resolution:** Added `waitUntil: 'networkidle0'` before capturing the PDF buffer.  

**Goals for Next Week:**  
• Build a standardized Vulnerability Catalog with CVSS 3.1 scoring formulas.  
• Develop interactive dashboard charts for severity donuts and risk trends.  
• Integrate parallel web search grounding for live threat intelligence feeds.  

**Mentor Feedback and Suggestions:**  
• **Feedback:** Great transition from research to working scan execution and PDF export.  
• **Suggestions:** Align findings with CVE/CWE standards and prevent PDF jobs from blocking event loop.  

**Additional Notes:**  
• Initialized git branches (`main`, `dev`, `atharv-dev`); smoke tests passing on production URLs.  

**Intern's Signature:** Atharv Gupta  
**Date:** 03-July-2026  

**Mentor's Signature:** ____________________  
**Date:** 03-July-2026  

---

## Weekly Internship Report (WEEK 8: 04-July-26 to 10-July-26)

**Intern's Name:** Atharv Gupta  
**Internship Week:** Week 8 (04-July-26 to 10-July-26)  
**Company/Organization Name:** Red Kross Research Foundation  
**Mentor's Name:** Shivam Mittal, Ojas Satardekar, Piyush Babele  
**Project Name:** ATHX Security Scanner — Enterprise API Vulnerability Detection Platform  

**Week Overview:**  
• Built and deployed Vulnerability Catalog Generator with CWEs and CVSS 3.1 formulas.  
• Created interactive SeverityChart Donut displaying real-time issue distributions.  
• Implemented Dynamic Security Posture Evolution Chart to track risk trends over time.  
• Built Scan Schedule Selector Popover for one-time, daily, and recurring scan jobs.  
• Integrated Web Search Grounding to attach verified source citations to AI insights.  
• Engineered Cyber HUD Console in chat header to monitor live latency and status.  
• Developed 3D Canvas Robot Mascot with eye-blink, laser sweep, and page patrol.  
• Implemented 3D Cyber Mesh Wave Canvas background with sine-wave grid animations.  

**Learning Outcomes:**  
• Mastered CVSS 3.1 calculation metrics including Base, Exploitability, and Impact.  
• Learned Canvas 2D/WebGL rendering, requestAnimationFrame, and UI physics.  
• Understood RAG search grounding, markdown citation parsing, and LLM fact checks.  
• Deepened knowledge of OWASP API Security Top 10 vulnerabilities and attack vectors.  

**Challenges Faced:**  
• **Challenge:** Frame drops occurred when running 3D canvas mesh and mascot on low-end PCs.  
  **Resolution:** Cached computed math values and throttled rendering when tab is inactive.  
• **Challenge:** AI Copilot occasionally referenced incorrect CVE IDs on newly found endpoints.  
  **Resolution:** Enforced strict regex citation checks backed by live web search results.  

**Goals for Next Week:**  
• Implement Multi-Agent AI Debate System (Planner, Fixer, Judge) for triage accuracy.  
• Add continuous speech-to-text recognition and dynamic OpenAPI 3.0 spec generation.  
• Build dual-mode Socket.IO WebSockets with auto HTTP polling fallback for cloud hosts.  

**Mentor Feedback and Suggestions:**  
• **Feedback:** Appreciated the creative Cyber HUD console and structured CVSS catalog.  
• **Suggestions:** Keep UI animations off the main thread and focus on multi-agent accuracy.  

**Additional Notes:**  
• Pushed 13 commits on July 10; verified responsive layouts on desktop and tablets.  

**Intern's Signature:** Atharv Gupta  
**Date:** 10-July-2026  

**Mentor's Signature:** ____________________  
**Date:** 10-July-2026  

---

## Weekly Internship Report (WEEK 9: 11-July-26 to 17-July-26)

**Intern's Name:** Atharv Gupta  
**Internship Week:** Week 9 (11-July-26 to 17-July-26)  
**Company/Organization Name:** Red Kross Research Foundation  
**Mentor's Name:** Shivam Mittal, Ojas Satardekar, Piyush Babele  
**Project Name:** ATHX Security Scanner — Enterprise API Vulnerability Detection Platform  

**Week Overview:**  
• Integrated Pollinations AI keyless models for reliable failover without rate limits.  
• Built recursive ZIP unarchiver utility to extract and inspect uploaded codebases.  
• Implemented continuous Web Speech Recognition UI for voice-driven scanner prompts.  
• Upgraded Settings with OAuth popups, branch selectors, and OpenAPI 3.0 export.  
• Engineered core Multi-Agent Consensus loop connecting Planner, Fixer, and Judge.  
• Built Socket.IO real-time telemetry with automatic HTTP long-polling fallback.  
• Redesigned Scan History portal with sparkline KPI cards and live WebSocket updates.  
• Optimized MongoDB query performance using field projection on scan list routes.  

**Learning Outcomes:**  
• Learned Multi-Agent System (MAS) patterns: role division, debate, and consensus.  
• Mastered browser Web Speech API, audio stream events, and mic permissions.  
• Understood WebSocket lifecycles, heartbeat frames, and serverless timeout limits.  
• Deepened skills in database indexing and selective projections with Mongoose.  

**Challenges Faced:**  
• **Challenge:** WebSockets dropped intermittently on cloud serverless deployments.  
  **Resolution:** Added automatic HTTP polling fallback with smooth UI progress interpolation.  
• **Challenge:** Fetching large scan logs caused browser memory spikes and UI stutter.  
  **Resolution:** Used selective field projections in MongoDB, loading full logs on-demand.  

**Goals for Next Week:**  
• Execute multi-sprint roadmap building DAG orchestrators and multi-agent roles.  
• Integrate ultra-fast Groq LPU (Llama 3.3 70B) and Gemini Flash for rapid analysis.  
• Construct an interactive React Flow DAG attack graph to visualize exploit paths.  

**Mentor Feedback and Suggestions:**  
• **Feedback:** Commended the resilient socket fallback and innovative voice-command UI.  
• **Suggestions:** Keep token latency minimal during multi-agent debates to preserve UX speed.  

**Additional Notes:**  
• Added auto-training conversation memory; voice commands tested with >95% accuracy.  

**Intern's Signature:** Atharv Gupta  
**Date:** 17-July-2026  

**Mentor's Signature:** ____________________  
**Date:** 17-July-2026  

---

## Weekly Internship Report (WEEK 10: 18-July-26 to 24-July-26)

**Intern's Name:** Atharv Gupta  
**Internship Week:** Week 10 (18-July-26 to 24-July-26)  
**Company/Organization Name:** Red Kross Research Foundation  
**Mentor's Name:** Shivam Mittal, Ojas Satardekar, Piyush Babele  
**Project Name:** ATHX Security Scanner — Enterprise API Vulnerability Detection Platform  

**Week Overview:**  
• Executed 150-Sprint roadmap scaling the platform to an enterprise security suite.  
• Integrated Model Context Protocol (MCP) server for external tool execution.  
• Built Cost-Latency Router across Groq LPU (Llama 3.3 70B), Gemini Flash, and OpenRouter.  
• Implemented 5-agent roster: Planner, Fixer, 4th LLM Judge, Reviewer, and Risk Agent.  
• Developed RAG Vector Ingestion and Reranker pipeline for grounded security findings.  
• Built React Flow DAG Attack Surface Map to visualize vulnerability blast radiuses.  
• Created CommandBlock, sandboxed HtmlPreviewBlock, and SqlBlock with download action.  
• Added smooth 0.42s & 0.75s page transitions and 5-stage pipeline animation modals.  
• Built Workspace Multi-Tenancy with member invites, RBAC, and secure workspace deletion.  

**Learning Outcomes:**  
• Mastered Groq LPU inference dynamics, achieving sub-second token stream response.  
• Learned DAG data structures, topological sorting, and node layouts with React Flow.  
• Understood sandboxed iframe security policies to block unauthorized script execution.  
• Gained deep expertise in enterprise RBAC patterns and multi-tenant schema isolation.  

**Challenges Faced:**  
• **Challenge:** Coordinating 87 commits on July 23 caused complex branch merge conflicts.  
  **Resolution:** Followed staged branch syncs (`atharv-dev` → `dev` → `main`) with pre-merge checks.  
• **Challenge:** Express body-parser rejected large codebase uploads with 413 error.  
  **Resolution:** Increased Express JSON payload limit to 50MB and optimized file streams.  

**Goals for Next Week:**  
• Implement and wire all 52 Parallel Security Scanner Probes for OWASP API coverage.  
• Build an Autonomous API Inventory Discovery Engine with deep JS crawler and fuzzer.  
• Create a Cryptographically Verifiable Audit Log recorder using SHA256 hashing.  

**Mentor Feedback and Suggestions:**  
• **Feedback:** Impressive sprint velocity (87 commits on Jul 23); Groq LPU integration is fast.  
• **Suggestions:** Add automated regression tests for agents and verify iframe sandbox boundaries.  

**Additional Notes:**  
• 109 total commits merged this week; Groq Llama 3.3 70B inference clocked under 450ms.  

**Intern's Signature:** Atharv Gupta  
**Date:** 24-July-2026  

**Mentor's Signature:** ____________________  
**Date:** 24-July-2026  

---

## Weekly Internship Report (WEEK 11: 25-July-26 to 31-July-26)

**Intern's Name:** Atharv Gupta  
**Internship Week:** Week 11 (25-July-26 to 31-July-26)  
**Company/Organization Name:** Red Kross Research Foundation  
**Mentor's Name:** Shivam Mittal, Ojas Satardekar, Piyush Babele  
**Project Name:** ATHX Security Scanner — Enterprise API Vulnerability Detection Platform  

**Week Overview:**  
• Integrated all 52 DAST Scanner Modules covering BOLA, JWT, SSRF, SQLi, and CORS.  
• Built Cryptographic Audit Logger computing SHA256 hash chains for tamper resistance.  
• Implemented API Inventory Module with deep JS crawler parsing minified bundles.  
• Built active API fuzzer with method mutation and protected route identification.  
• Added parsers for `robots.txt` and `sitemap.xml` plus dynamic target website logos.  
• Classified protocol types: REST, WebSocket, SSE Stream, gRPC-Web, WebHook, and SOAP.  
• Overhauled Queue Monitor with live throughput SVG wave, worker grid, and CSV export.  
• Created full-bleed Settings with 30 avatars, 4 themes, and Web Audio SFX synth.  
• Released v3.2 STABLE Enterprise version with cryptographic compliance certs.  

**Learning Outcomes:**  
• Mastered API flaw exploitation mechanics: BOLA, JWT algorithm confusion, and SSRF.  
• Learned AST regex parsing heuristics to extract hidden routes from client bundles.  
• Understood BullMQ job telemetry, worker concurrency, and Redis memory lifecycles.  
• Implemented HMAC-SHA256 hash chaining to ensure tamper-proof audit trails.  

**Challenges Faced:**  
• **Challenge:** Deep JS crawling picked up false routes from third-party vendor scripts.  
  **Resolution:** Added domain filtering and preflight OPTIONS/HEAD requests to verify routes.  
• **Challenge:** Mongoose threw `OverwriteModelError` during fast development reloads.  
  **Resolution:** Used `mongoose.models.AuditLog || mongoose.model(...)` export pattern.  

**Goals for Next Week:**  
• Integrate external Threat Intel feeds (Vulners, NVD, Shodan, VirusTotal) with fallback.  
• Harden cloud deployment resilience to handle Render 50-second free tier cold starts.  
• Complete enterprise Mermaid architecture diagrams and prepare final project handover.  

**Mentor Feedback and Suggestions:**  
• **Feedback:** Commended the 52 scanner probes and cryptographic audit recorder implementation.  
• **Suggestions:** Add in-memory caching for threat intel to prevent upstream rate-limit failure.  

**Additional Notes:**  
• Tagged v3.2 STABLE; all 52 scanner probe tests pass with zero cross-probe pollution.  

**Intern's Signature:** Atharv Gupta  
**Date:** 31-July-2026  

**Mentor's Signature:** ____________________  
**Date:** 31-July-2026  

---

## Weekly Internship Report (WEEK 12: 01-August-26 to 14-August-26)

**Intern's Name:** Atharv Gupta  
**Internship Week:** Week 12 (01-August-26 to 14-August-26) — Final Project Completion  
**Company/Organization Name:** Red Kross Research Foundation  
**Mentor's Name:** Shivam Mittal, Ojas Satardekar, Piyush Babele  
**Project Name:** ATHX Security Scanner — Enterprise API Vulnerability Detection Platform  

**Week Overview:**  
• Integrated live multi-source threat intel feeds: Vulners, NVD, Shodan, and VirusTotal.  
• Built zero-latency local catalog fallback to safeguard against upstream API limits.  
• Increased Axios timeout to 120s and added retry UI to handle Render backend cold starts.  
• Hardened backend AI, Auth, Inventory, and Scanner controllers across all edge cases.  
• Enhanced frontend Copilot, Dashboard, and Sidebar with resilient production states.  
• Replaced legacy ASCII art with comprehensive Mermaid flowcharts and sequence diagrams.  
• Embedded high-resolution visual architecture diagrams into enterprise documentation.  
• Updated project sprint log (`project_log.md`) with 224-commit history and milestone maps.  
• Formalized proprietary enterprise license and intellectual property attribution terms.  
• Completed end-to-end regression testing and final project handover demonstration.  

**Learning Outcomes:**  
• Mastered multi-vendor threat intelligence aggregation and CVE data normalization.  
• Learned resilience engineering for cloud serverless cold starts and gateway timeouts.  
• Mastered enterprise-grade documentation engineering and Mermaid architecture modeling.  
• Gained deep insights into software licensing, copyright attribution, and IP protection.  
• Acquired comprehensive experience in full-lifecycle enterprise product delivery.  

**Challenges Faced:**  
• **Challenge:** NVD and VirusTotal APIs frequently hit rate limits during batch testing.  
  **Resolution:** Built an in-memory threat cache with instant fallback to local vulnerability catalog.  
• **Challenge:** Inactive Render web services caused 504 Gateway Timeouts on initial scans.  
  **Resolution:** Set Axios timeout to 120s and added user-friendly cold-start alerts and retry button.  

**Goals for Next Week:**  
• None (Project Successfully Completed & Final Delivery Sign-off Concluded).  

**Mentor Feedback and Suggestions:**  
• **Feedback:** Outstanding end-to-end project execution, architecture design, and final delivery.  
• **Suggestions:** Well done on achieving 100% project completion; maintain the documentation for future scaling.  

**Additional Notes:**  
• 100% project completion achieved; all 224 commits synchronized and final evaluation passed.  

**Intern's Signature:** Atharv Gupta  
**Date:** 14-August-2026  

**Mentor's Signature:** ____________________  
**Date:** 14-August-2026  
