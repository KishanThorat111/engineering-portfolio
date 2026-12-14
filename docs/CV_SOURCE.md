# CV SOURCE — canonical content for /cv and /cv.pdf
<!-- Source of truth for the site CV page and PDF. Rewritten 12 Dec 2026 from
     the owner's December 2026 CV and LinkedIn profile (the owner's career
     update brief, section 3; see PHASE_LOG C1). It
     supersedes the Aug 2026 PRIMARY and MASTER CVs, which remain in git
     history. Per the Truth Constitution: site, PDF, and this file must state
     identical facts. -->

**KISHAN THORAT**

Software Engineer | Full-Stack and AI Automation

Belagavi (Belgaum), Karnataka, India  ·  +91 95386 65107  ·  contact@kishanthorat.com

linkedin.com/in/kishanthorat  ·  github.com/KishanThorat111  ·  kishanthorat.com

Open to Software Engineer, Full-Stack, Forward Deployed Engineer and AI automation roles;
remote from India, or relocating to the UK, UAE or US. Available immediately.

**SUMMARY**

Software engineer working across the full stack and AI automation since 2022. Builds, tests and maintains production web applications with Node.js, React, Next.js, TypeScript, PostgreSQL and MongoDB on Azure, AWS and GCP, and automates business workflows with n8n and LLM APIs. Day-to-day strengths: fixing defects, shipping features, code audits, release testing and documentation. Took a multi-tenant hospital platform from first commit to daily production use as its only engineer. Works remotely with UK teams.

**PROFESSIONAL EXPERIENCE**

**Software Engineer** — Vedha IT Solutions · Nov 2025 – Nov 2026 · Remote, India · Full-time

- Fixed defects and delivered features on OPS360, a cloud business-operations platform, in a React, Node.js, Express and MongoDB codebase.
- Deployed and operated a self-hosted n8n platform on an Azure VM in queue mode with Redis for multiple customers.
- Built production n8n workflows: AI customer-support chatbots on WhatsApp Business API, restaurant booking agents using Google Calendar and Sheets, automated CV screening and lead generation.
- Automated tenant provisioning through the n8n REST API, so a new subscriber's database, cloud resources and workflow are created with no manual steps.
- Audited 16 product modules across about 10 microservices for code quality and compliance, fixed defects and supported UK GDPR and India DPDP reviews.
- Led testing: triaged bugs, managed the defect backlog and coordinated fixes; ran daily stand-ups.
- Built a 1,500+ page Confluence knowledge base across 10 team spaces.

OPS360 is described only as "a cloud business-operations platform"; who owns it is not named.

**Software Engineer** — Delisys Technologies · Jan 2023 – Oct 2025 · Remote (UK company) · Full-time

- Fixed defects across front end, back end and APIs on the company's web products for UK clients.
- Improved existing features and built new ones, from requirement through to release.
- Handled support tickets and customer complaints: investigated, documented cause and resolution, tracked to closure.
- Ran recurring audits of product pages and features and functional and regression testing for each release.
- Worked with the products' Microsoft Azure environments for hosting and deployments; maintained technical and user documentation.
- Technologies: JavaScript, TypeScript, Node.js, REST APIs, SQL, MongoDB, Azure, Git, Postman, Jira.

Product names are confidential. No Delisys product is named, and OPS360 is not part of this entry.

**FREELANCE EXPERIENCE**

**Freelance Software Engineer** — KLE Dr. Prabhakar Kore Hospital & MRC and KLE Hotel Management, Belagavi · Mar 2026 – Oct 2026 · Freelance, alongside the full-time role

- Designed, built and operate a multi-tenant housekeeping platform, live at the hospital since March 2026: QR and photo proof of cleaning, staff attendance, QR complaints and NABH compliance reports across 100+ QR-coded locations.
- Backend in Node.js, Fastify, Prisma and PostgreSQL: 198 API endpoints, 25 data models, role-based access and per-hospital data isolation verified by tests.
- Resolved a production out-of-memory incident by moving report queries into PostgreSQL aggregations; in a reproduction on production-scale synthetic data, five concurrent dashboard sessions went from crashing a 400 MB container to using 73 MiB.
- GitHub Actions deployments to a GCP VM (Docker Compose, Caddy, Cloudflare R2 storage) with readiness checks and automatic rollback.
- AI assistant over live data using Vertex AI Gemini and Azure OpenAI with per-hospital token budgets; personal fields encrypted with AES-256-GCM.
- Admissions website for KLE Hotel Management with enquiry capture and an admin panel (React, Next.js, Cloudflare Workers).

**Web Developer (Freelance)** — Vajra Global Limited · Mar 2023 – Dec 2023 · Remote (UK client)

- Designed and built the company's mobile-friendly IT services website; built demo applications, AI bots and AI agents to client requirements; maintained project documentation.

**Full-Stack Developer (Freelance)** — Avant Data Ltd · Nov 2022 – Oct 2023 · Remote (UK client)

- Built a full-stack e-commerce proof of concept with Angular, TypeScript, Node.js, Express and MongoDB: catalogue, search, cart, checkout, admin panel, JWT authentication and role-based access.
- Built the company's IT services website and WordPress tech blog, and AI bots on WhatsApp and Telegram, including a billing bot for a solicitors' firm that turns dictated hours into a finished invoice.

**SKILLS**

- Languages: JavaScript, TypeScript, Python, SQL, HTML, CSS
- Backend: Node.js, Fastify, Express.js, REST APIs, JWT authentication, role-based access control, Prisma, Zod
- Frontend: React, Next.js, Angular, Tailwind CSS, Vite, Progressive Web Apps (offline-first)
- Databases: PostgreSQL (including row-level security), MongoDB, Redis, SQLite
- Cloud and DevOps: Microsoft Azure, AWS (EC2, S3, SES), Google Cloud Platform (Compute Engine, Vertex AI), Cloudflare (R2, Workers, Tunnel), Docker, Docker Compose, GitHub Actions CI/CD, Caddy, Linux
- AI and automation: n8n (self-hosted, queue mode), LLM integration (Google Gemini, OpenAI, Azure OpenAI, Claude), AI chatbots on WhatsApp and Telegram, Claude Code, GitHub Copilot, Model Context Protocol (MCP)
- Testing and quality: Playwright, integration and regression testing, API testing with Postman, code audits
- Practices and tools: multi-tenant SaaS, Agile, Git, GitHub, Jira, Confluence, technical documentation

**EDUCATION**

- Bachelor of Engineering (B.E.), Electrical and Electronics Engineering — Angadi Institute of Technology and Management (VTU) · 2014 – 2018. Assessed by Ecctis as comparable to a UK Bachelor (Honours) degree.
- Master of Science (M.Sc.), Yoga — Annamalai University · 2020 – 2022.

**CERTIFICATES (2024)**

DevOps Professional Certificate (PagerDuty) · Docker Foundations Professional Certificate (Docker) · JavaScript Foundations Professional Certificate (Mozilla) · Career Essentials in GitHub (GitHub) · Career Essentials in Generative AI (Microsoft)

**LANGUAGES**

English (CEFR C1, assessed by Ecctis UK), Hindi, Marathi, Kannada

---

## SYSTEMS AND PROJECTS (status checked 12 Dec 2026)

Feeds the case-study status lines and limitations and the /experience "Also built" strip.

| System | Status | Notes |
| --- | --- | --- |
| WTMS, hospital housekeeping platform | Live in production since March 2026 at KLE Dr. Prabhakar Kore Hospital & MRC | Runs on a GCP VM with Cloudflare R2. One hospital. The offline phone outbox is built and tested but not yet released to production. |
| Praxis, digital lab journal for colleges | Six releases in December 2026; demo live at praxis-demo.kodspot.app; the college pilot has not started | Built for KLE Hotel Management. Specification and architecture are mine; built with AI-assisted development under my review. React, TypeScript, Fastify, PostgreSQL row-level security, AWS EC2, S3, SES. |
| Electrical maintenance platform | Pre-launch; server switched off (Dec 2026) | 681 API tests and 236 browser tests passing at its November 2026 audit. |
| Menu Scanner, QR menu SaaS | Built and deployed February to July 2026; application server switched off since 5 December 2026 | Razorpay subscriptions and UPI links. Not live. |
| AI business apps on self-hosted n8n | Live in production since November 2026 (chat.kodspot.online) | Website chatbot, CV screening, marketing tool; n8n in queue mode on AWS EC2 with PostgreSQL and Redis. |
| AI ordering and billing bots on Telegram | Built July to September 2025 for UK businesses | Python, Google Gemini, Docker, GitHub Actions. |
| This portfolio | Static site live; the control plane is retired and /live/ replays a recording | The existing disclosure stands. |

## BACKGROUND (not on the CV; used by /about and /experience only)

Earlier career (2018–2022): operations supervision (Ace Comfort Solutions) and teaching (KLE International School) alongside a distance master's degree, before a full-time transition into software engineering in 2022.
